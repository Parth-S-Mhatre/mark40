# Mark40

Mark40 helps a developer understand and learn an existing GitHub repository. It indexes repository files, answers codebase questions with retrieved context, builds a cited learning roadmap, recommends related YouTube videos, and drafts small code changes as reviewable diffs.

## What it does

- **GitHub sign-in and repository access:** OAuth access is used to list, search, import, and index repositories the signed-in user can access.
- **Repository indexing and chat:** Code files are filtered, chunked, embedded, and stored in PostgreSQL with pgvector. Chat retrieves chunks for the selected repository and streams answers with file citations.
- **Learning roadmaps:** A user can generate or regenerate a project overview and an ordered roadmap, then save module progress.
- **YouTube recommendations:** Videos are found and ranked using repository concepts and YouTube title/description metadata. Mark40 does not fetch captions, transcripts, audio, or video for indexing. A recommendation may be played in the learning view.
- **Code proposals:** The model can return an explained, source-grounded patch for review. Proposals are not automatically applied to a repository or pushed to GitHub.

Repository learning is available for the user's own accessible repositories; there are no separate company and individual account types.

## Architecture and stack

| Area | Technology |
| --- | --- |
| Web app | Next.js 16, React 19, TypeScript |
| API | Java 21, Spring Boot 4, Spring AI |
| Authentication | GitHub OAuth 2.0, server-side session cookie, CSRF protection |
| Persistence and vectors | PostgreSQL, pgvector; Neon for hosted database |
| Chat and embeddings | NVIDIA NIM through an OpenAI-compatible chat client and the NVIDIA embedding adapter |
| Video search | YouTube Data API v3 (optional) |
| Hosting | Render API, Netlify or Vercel web app |

The main backend areas are `backend/src/main/java/Mark40/backend/controllers` and `.../services`. The frontend is organized under `client/app`, `client/components`, `client/hooks`, and `client/lib`.

## Run locally

Prerequisites: Java 21, Node.js 22, npm, and Docker (for the local PostgreSQL/pgvector service).

1. Start PostgreSQL from the repository root:

   ```bash
   docker compose up -d postgres
   ```

   The compose service exposes PostgreSQL on `localhost:5433`, creates the `devpilot` database, and enables pgvector through `docker/postgres/init-extensions.sql`.

2. Configure the backend without committing secrets:

   ```bash
   cp backend/.env.example backend/.env
   ```

   Set `NVIDIA_API_KEY`, `GITHUB_CLIENT_ID`, and `GITHUB_CLIENT_SECRET` in `backend/.env`. Set `YOUTUBE_DATA_API_KEY` if video recommendations are wanted. The local GitHub OAuth callback URL is `http://localhost:8080/login/oauth2/code/github`.

3. Start the API in a terminal:

   ```bash
   cd backend
   SPRING_PROFILES_ACTIVE=nvidia ./mvnw spring-boot:run
   ```

   The default local database values match `docker-compose.yml`. For a different database, set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in `backend/.env`.

4. In another terminal, configure and start the web app:

   ```bash
   cp client/.env.example client/.env.local
   cd client
   npm install
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). The default API URL is `http://localhost:8080`.

Frontend commands from `client/`: `npm run dev`, `npm run build`, `npm run start`, and `npm run lint`.

## Configuration reference

### Backend

Use `backend/.env.example` as the local template. Do not commit `.env` files or paste secret values into source files.

| Variable | Purpose |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | Use `nvidia` to activate the NVIDIA NIM configuration. |
| `NVIDIA_API_KEY` | NVIDIA NIM chat API key; also used for embeddings unless a separate key is set. |
| `NVIDIA_NIM_CHAT_MODEL` | Optional chat model override; defaults are defined in `application-nvidia.properties`. |
| `NVIDIA_NIM_EMBEDDING_MODEL` | Optional embedding model override; must return the configured vector dimensions. |
| `NVIDIA_EMBEDDING_API_KEY` | Optional separate key for embedding requests. |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Database connection. Hosted JDBC URL format: `jdbc:postgresql://<host>/<database>?sslmode=require`. |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub OAuth application credentials. |
| `FRONTEND_URL` | Frontend origin used for login redirects. |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origin(s), comma-separated, without trailing slashes. |
| `SESSION_COOKIE_SAME_SITE`, `SESSION_COOKIE_SECURE` | Session-cookie behavior. Local defaults are `lax` and `false`; cross-site production commonly needs `None` and `true`. |
| `TOKEN_ENCRYPTOR_PASSWORD`, `TOKEN_ENCRYPTOR_SALT` | Protect stored GitHub tokens. Keep stable: changing them can make existing encrypted tokens unreadable. |
| `YOUTUBE_DATA_API_KEY` | Optional YouTube Data API v3 key. |

Chat and embedding model IDs, base URLs, and vector dimensions are configured in `backend/src/main/resources/application-nvidia.properties`. The current vector store is 1536 dimensions. Changing the embedding model or dimensions may require a planned vector migration and repository re-indexing; don't change it casually.

### Frontend

`NEXT_PUBLIC_API_BASE_URL` is the public backend URL, for example `https://mark40-api.onrender.com`. It is included in browser code, so it must not contain credentials or other secrets.

## Deploy

### 1. Database on Neon

Create a Neon project, branch, and database. In its SQL editor, enable pgvector:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Use the **direct** Neon connection details to obtain host, database, username, and password. In backend hosting settings, use a JDBC URL such as `jdbc:postgresql://<host>/<database>?sslmode=require` and provide username/password separately. Never add Neon credentials to this repository.

### 2. Backend on Render

Create the Render Blueprint from root `render.yaml`. It defines a Docker web service in `backend/`; it does not provision the database. Set the Blueprint's prompted environment values:

- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`
- `NVIDIA_API_KEY`
- `TOKEN_ENCRYPTOR_SALT` (generate a 16-character hex value, e.g. `openssl rand -hex 8`)
- `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` (set after the frontend has a URL)
- Optional `YOUTUBE_DATA_API_KEY`

Render generates `TOKEN_ENCRYPTOR_PASSWORD` from the Blueprint. Keep both token-encryption values stable after users connect GitHub. The service health check is `/api/auth/login-url`. Free instances can sleep while idle.

Set the GitHub OAuth app callback to `https://<render-api-host>/login/oauth2/code/github`. The local callback remains `http://localhost:8080/login/oauth2/code/github`. If OAuth credentials have ever been committed or shared, rotate the client secret before production use.

### 3. Frontend on Netlify or Vercel

**Netlify:** Import the repository. Set the base directory to `client`, build command to `npm run build`, and use the repository's `netlify.toml` configuration (publish `.next`). Keep Netlify's Next.js Runtime enabled so dynamic routes and server-rendered pages are deployed. Set `NEXT_PUBLIC_API_BASE_URL` to the Render API URL, without a trailing slash. Don't set the publish directory to the base directory.

**Vercel:** Import the repository and set Root Directory to `client`. Vercel detects Next.js; `client/vercel.json` declares the framework. Set `NEXT_PUBLIC_API_BASE_URL` to the Render API URL.

After the frontend deploys, update Render's `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` to its exact origin, then redeploy the backend. Add any allowed preview origins explicitly. Configure the GitHub OAuth callback to the backend URL, not the frontend URL.

The session uses secure cookies in hosted configuration. Separate provider domains may require `SameSite=None; Secure`; browsers can restrict third-party cookies. Custom frontend/API subdomains under the same parent domain can make session behavior more reliable.

## API areas

Controllers are under `/api`:

- `/api/auth` — login URL, CSRF token, and current user.
- `/api/repos` — list/search/import repositories, request indexing, and read indexing status.
- `/api/chat` — chat sessions and streamed messages.
- `/api/repos/{repositoryId}/learning-plan` and `/api/learning-plans` — roadmap generation and retrieval.
- `/api/learning-plans/{planId}/progress` — module progress.
- `/api/repos/{repositoryId}/videos` — YouTube recommendations.
- `/api/repos/{repositoryId}/code-proposals` and `/api/code-proposals` — generated code proposals.

Authenticated repository operations are scoped to the current user. CSRF protection is enabled for browser state-changing requests; the frontend obtains the token from `/api/auth/csrf`.

## YouTube usage and limits

Recommendations require a backend `YOUTUBE_DATA_API_KEY`; the key must never be placed in the frontend. Current backend configuration caps usage at 75 shared search calls and 2 search calls per user. Recommendations use YouTube metadata and repository concepts, with relevance prioritized over view count. If the key is missing or quota is exhausted, repository chat and roadmaps remain available.

## Security and operations

- Keep backend `.env`, OAuth secrets, NVIDIA and YouTube keys, and database credentials out of Git.
- Only the frontend API base URL is public configuration.
- Use separate OAuth credentials for local and production environments where practical.
- Restrict CORS to exact trusted frontend origins.
- Keep the token encryption password and salt stable and private.
- Back up Neon data and check provider plan limits before depending on free hosting for important workloads.
- Embedding model changes can invalidate vector compatibility; verify model dimensions and plan re-indexing before changing them.

## Repository documentation

This README is the canonical project, local setup, configuration, feature, and deployment guide. `client/AGENTS.md` and `client/CLAUDE.md` are kept as client-side contributor/agent guidance files.
