# Mark40 Learning Project Feature Plan

**Status:** Implementation in progress  
**Last revised:** 2026-11-27

## Implementation tracking

- GitHub repository search and authorized repository import are implemented in the repository API and repository page.
- Selecting a repository imports and indexes it, then opens the learning page. A default beginner roadmap is generated after indexing; users can regenerate it for another goal or experience level.
- Roadmaps are persisted, generated asynchronously, checked for valid structure and indexed-file citations, and support per-module progress.
- YouTube recommendations use the repository roadmap concepts, YouTube title/description metadata, and vector similarity. They do not ingest captions, transcripts, audio, or video. Results are ranked with relevance as the main signal and views as a secondary signal.
- Code generation produces a source-cited patch for review and download. It does not apply changes or write to GitHub.
- Configure `YOUTUBE_DATA_API_KEY` in the backend environment to enable recommendations. Without it, roadmap and code learning remain available and the video section explains that recommendations are unavailable.
- Initial compile/type/lint checks are being run during implementation. Live GitHub, NVIDIA generation, YouTube API, and end-to-end behavior still need environment-backed verification.

## Product goal

Extend Mark40 from repository-grounded chat into a repository learning experience. After GitHub authentication, a user searches for and selects a repository they can access. Mark40 indexes its code, explains the project, creates a cited learning roadmap, recommends relevant YouTube videos, and helps the user learn through chat and practical code tasks.

This is a single-user product feature. Company onboarding was an example use case, not a requirement for organization accounts, workspaces, roles, or team administration.

## Product decisions

- Repository access remains governed by GitHub authorization and per-user ownership/access checks.
- YouTube is a recommendation and playback source. Do not extract captions, transcripts, audio, or video content.
- Use video title and description metadata to measure relevance to repository concepts. Metadata may be embedded in the vector store, tagged as video metadata, and used to rank recommendations.
- Combine content relevance with video popularity. Popularity should help rank relevant candidates, not make unrelated high-view videos outrank useful ones.
- Chat answers, lessons, and code tasks should cite the repository sources that support them.
- Generated code starts as a reviewable diff. Do not silently write files, commit, or create pull requests.
- Keep existing repository indexing and repository chat working while adding the learning experience alongside them.

## Current codebase foundation

- `backend/src/main/java/Mark40/backend/services/indexing/IndexingService.java` fetches and indexes repository files asynchronously.
- `backend/src/main/java/Mark40/backend/services/indexing/CodeChunker.java` splits code into vector-store documents.
- `backend/src/main/java/Mark40/backend/services/ai/CodeContextRetriever.java` retrieves chunks scoped by `repoId`.
- `backend/src/main/java/Mark40/backend/services/ChatService.java` orchestrates repository chat, retrieval, prompt creation, and streaming.
- `backend/src/main/java/Mark40/backend/services/ai/NvidiaNimEmbeddingModel.java` provides NVIDIA embedding integration with query and passage modes.
- `client/components/dashboard/repo-dashboard.tsx` and the repository API provide the starting point for repository discovery and selection.

The feature should reuse this flow where it fits. Existing repository chat should remain available independently of roadmap generation.

## Proposed user journey

1. User signs in through GitHub.
2. User searches for a repository they can access and selects it.
3. Mark40 creates or opens that user's learning project for the repository.
4. Mark40 indexes the repository and reports progress and errors.
5. Mark40 analyzes repository structure and generates a cited project overview and learning roadmap.
6. Mark40 finds relevant YouTube videos from the repository's concepts and displays them as embedded videos.
7. User follows lessons, asks questions in repository chat, and completes practical code tasks.
8. Mark40 saves roadmap progress so the user can return later.

## Implementation stages

### Stage 1: Repository discovery and selection

**Work**

- Add repository search after GitHub authentication.
- Support selecting a public repository or a private repository the authenticated user is authorized to read.
- Reuse the existing repository record when the selected repository is already synced; otherwise add an import path that persists it for the current user.
- Keep every endpoint scoped to the authenticated user and verify repository access before indexing, chatting, or generating roadmap material.
- Include loading, empty, rate-limit, permission-denied, and import-error states in the UI.

**Completion criteria**

- A user can search, select, and index an accessible repository.
- A user cannot read or index a repository belonging to another account without GitHub authorization.
- Existing repository listing and indexing continue to work.

### Stage 2: Repository analysis

**Work**

- Build an initial project profile from the README, directory tree, dependency manifests, language mix, tests, entry points, and selected code chunks.
- Extract likely application areas and concepts such as authentication, persistence, API boundaries, UI structure, and deployment.
- Store a versioned analysis result so a roadmap can be regenerated after re-indexing.
- Require source references for claims about this particular repository.

**Completion criteria**

- The profile identifies major technologies and project modules with file citations.
- Missing or incomplete source material is reported instead of invented.

### Stage 3: Cited learning roadmap

**Work**

- Let the user select a learning goal and experience level.
- Generate an ordered set of modules with prerequisites, outcomes, estimated effort, explanations, exercises, checkpoints, and repository citations.
- Generate structured output and validate it against an application schema before saving.
- Persist roadmap versions and per-user progress, including completed lessons and the resume point.
- Keep generated learning material linked to the repository index version it was based on.

**Suggested records**

- `LearningPlan`: repository, user, goal, experience level, generated version, source index version, status, created/updated timestamps.
- `LearningModule`: plan, order, title, objective, prerequisites, estimated minutes, lesson content, exercise, checkpoint, citations.
- `LearningProgress`: user, plan/module, completion state, notes, and updated timestamp.

These are starting points, not fixed schema requirements. Existing `Repository` and chat records should not need a destructive migration.

**Completion criteria**

- A user can create, view, resume, and regenerate a roadmap.
- Project-specific lessons include citations that open the relevant repository file.
- Roadmap generation failures do not damage the existing repository index or chat history.

### Stage 4: YouTube recommendations using metadata only

**Work**

- Derive focused search terms from the repository profile and roadmap concepts.
- Use YouTube Data API search to collect candidate videos, then retrieve available video statistics and details for those candidates.
- Embed each candidate's title and description only if vector-based matching improves recommendations. Store metadata with fields such as `repoId`, `sourceType=video_metadata`, `videoId`, `title`, `description`, `channelTitle`, `publishedAt`, and `viewCount`.
- Rank candidates using a relevance-first score. Use popularity as a secondary signal and optionally include freshness as a tie-breaker.
- Deduplicate videos across concept searches and cache recommendation metadata to limit repeated API calls.
- Show the title, channel, view count, thumbnail, and an embedded player. Keep an external YouTube link available if embedding is unavailable.
- Keep the YouTube API key on the backend in an environment variable such as `YOUTUBE_DATA_API_KEY`.

**Explicitly out of scope**

- Caption or transcript retrieval.
- Audio/video downloading or transcription.
- Claiming that a recommended video has been reviewed or validated beyond its metadata and relevance score.

The YouTube Data API supports relevance and view-count ordering, and video details expose title/description and view-count metadata. A blended ranking is preferable to sorting solely by view count. See the [YouTube search API](https://developers.google.com/youtube/data/reference/rest/v3/search/list) and [video resource documentation](https://developers.google.com/youtube/data/reference/rest/v3/videos).

**Completion criteria**

- Recommendations are about the selected repository's concepts, not just its name.
- The user can play a recommended video in the learning page.
- No transcript or media content is stored or embedded.
- Missing API credentials or unavailable videos degrade gracefully without blocking repository learning.

### Stage 5: Learning interface and progress

**Work**

- Add a repository learning page with project overview, indexing state, roadmap modules, progress, and recommended videos.
- Add a lesson view with repository citations and an action to ask a follow-up question in the existing chat.
- Provide clear states for roadmap generation, no recommendations, and indexing or generation errors.
- Keep repository chat accessible from the learning page and preserve existing chat sessions.

**Completion criteria**

- Users can move between overview, roadmap, lesson, video, and chat without losing their progress.
- The UI distinguishes code-grounded claims from general explanations.

### Stage 6: Code generation as reviewed diffs

**Work**

- Add learning tasks that ask Mark40 to propose a small code change based on retrieved repository context.
- Return a patch/diff with an explanation, cited source files, and any assumptions.
- Let the user inspect, copy, or download the diff before considering later options such as applying it.
- Add validation in an isolated execution environment only after the reviewed-diff workflow is reliable.
- Treat branch creation or pull-request creation as a later, explicit permissioned feature.

**Completion criteria**

- Generated changes are visible and reviewable before any repository write occurs.
- The response explains how the patch relates to the learning objective and cites relevant files.
- Existing read-only repository access remains read-only.

## Vector and embedding considerations

- Keep repository code vectors and video metadata vectors distinguishable with metadata such as `sourceType=code` and `sourceType=video_metadata`.
- Scope every similarity search and delete operation to the selected user's repository ID and source type as appropriate.
- Use the same embedding model and compatible dimensions for indexed documents and query embeddings.
- The current PGVector setup is configured for 1536 dimensions. Confirm the exact NVIDIA NIM model's supported dimension before indexing; changing dimensions requires a planned vector-table migration and re-indexing.
- NVIDIA embedding models may use distinct `passage` and `query` input types. Keep these correct for document indexing and search queries; see the [NVIDIA embeddings API](https://docs.nvidia.com/nim/nemo-retriever/embedding/latest/use-the-api-openai.html).

## Suggested API shape

Names can change to fit the existing API conventions.

- `GET /api/repos/search?q=...` — search repositories accessible to the authenticated GitHub user.
- `POST /api/repos/import` — add an authorized repository to the user's saved repository list.
- `POST /api/repos/{repoId}/learning-plan` — create or regenerate the learning plan.
- `GET /api/repos/{repoId}/learning-plan` — return the current plan and progress.
- `PATCH /api/learning-plan/modules/{moduleId}/progress` — update lesson progress.
- `GET /api/repos/{repoId}/videos` — return cached, ranked YouTube recommendations.
- Existing repository chat endpoint remains the source-grounded Q&A path.

## Quality, security, and operational checks

- Verify repository ownership/access at every API boundary.
- Ensure vector retrieval and deletion are always scoped to the selected repository.
- Validate roadmap structure and citations before persisting generated output.
- Handle GitHub and YouTube API limits with pagination, caching, bounded candidate counts, and clear retry states.
- Keep external API keys and OAuth secrets out of source control and client-side code.
- Track index version and model configuration so stale roadmaps and vectors can be identified after a repository or embedding-model change.
- Evaluate roadmap usefulness, citation correctness, video relevance, and generated-diff quality against a small set of representative repositories before broad release.

## Recommended first release

Implement repository search/selection, repository analysis, a cited roadmap, and metadata-based YouTube recommendations with embedded playback. Keep code generation as reviewed diffs for a follow-up stage. This delivers the learning experience without requiring transcript extraction or repository write access.
