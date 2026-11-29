export type IndexStatus = "PENDING" | "INDEXING" | "READY" | "FAILED";

export type User = {
  id: string;
  githubId: number;
  githubUsername: string;
  displayName: string;
  avatarUrl: string | null;
};

export type Repository = {
  id: string;
  githubRepoId: number;
  owner: string;
  name: string;
  fullName: string;
  isPrivate: boolean;
  defaultBranch: string;
  language: string | null;
  htmlUrl: string | null;
  description: string | null;
  indexStatus: IndexStatus;
  indexedAt: string | null;
  chunkCount: number;
  filesTotal: number;
  filesProcessed: number;
  errorMessage: string | null;
};

export type RepositorySearchResult = Omit<Repository, "id" | "indexStatus" | "indexedAt" | "chunkCount" | "filesTotal" | "filesProcessed" | "errorMessage">;

export type RoadmapCitation = { filePath: string; reason: string };
export type RoadmapModule = {
  title: string;
  objective: string;
  difficulty: string;
  estimatedMinutes: number;
  concepts: string[];
  lesson: string;
  exercise: string;
  checkpoint: string;
  citations: RoadmapCitation[];
};
export type LearningRoadmap = {
  projectSummary: string;
  concepts: string[];
  modules: RoadmapModule[];
};
export type LearningPlan = {
  id: string;
  repositoryId: string;
  goal: string;
  experienceLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  status: "GENERATING" | "READY" | "FAILED";
  roadmap: LearningRoadmap | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};
export type RecommendedVideo = {
  videoId: string;
  title: string;
  description: string;
  channelTitle: string;
  thumbnailUrl: string;
  videoUrl: string;
  viewCount: number;
  publishedAt: string;
};
export type VideoRecommendations = {
  available: boolean;
  message: string | null;
  videos: RecommendedVideo[];
};
export type LearningProgress = { moduleIndex: number; completed: boolean; updatedAt: string };
export type CodeProposal = {
  id: string;
  repositoryId: string;
  task: string;
  title: string | null;
  summary: string | null;
  status: "GENERATING" | "READY" | "FAILED";
  unifiedDiff: string | null;
  citations: Citation[];
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};

export type IndexStatusResponse = {
  repositoryId: string;
  indexStatus: IndexStatus;
  filesTotal: number;
  filesProcessed: number;
  chunkCount: number;
  indexedAt: string | null;
  errorMessage: string | null;
};

export type ChatSession = {
  id: string;
  repositoryId: string;
  title: string;
  createdAt: string;
};

export type Citation = {
  filePath: string;
  startLine: number | null;
  endLine: number | null;
  language: string | null;
};

export type ChatMessage = {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  citations: Citation[];
  createdAt: string;
};


export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getApiBaseUrl() {
  return process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
}

export function getGithubLoginUrl() {
  return `${getApiBaseUrl()}/oauth2/authorization/github`;
}

let csrfTokenRequest: Promise<string> | null = null;

export async function getCsrfToken() {
  if (typeof document === "undefined") return undefined;
  const tokenCookie = document.cookie.split(";").map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith("XSRF-TOKEN="));
  if (tokenCookie) return decodeURIComponent(tokenCookie.slice("XSRF-TOKEN=".length));

  // On a separately hosted frontend, the browser cannot expose Render's
  // host-only XSRF cookie to JavaScript. Fetch the matching token over CORS.
  if (!csrfTokenRequest) {
    csrfTokenRequest = fetch(`${getApiBaseUrl()}/api/auth/csrf`, {
      credentials: "include",
      headers: { Accept: "application/json" },
    }).then(async (response) => {
      if (!response.ok) {
        throw new ApiError(response.status, await parseError(response));
      }
      const data = await response.json() as { token: string };
      return data.token;
    }).catch((error: unknown) => {
      csrfTokenRequest = null;
      throw error;
    });
  }
  return csrfTokenRequest;
}

async function parseError(res: Response): Promise<string> {
  try {
    const body = await res.text();
    if (!body.trim()) return res.statusText || "Request failed";
    try {
      const data = JSON.parse(body);
      return data.message ?? data.error ?? body;
    } catch {
      return body;
    }
  } catch {
    return res.statusText || "Request failed";
  }
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let res: Response;
  const method = (init?.method ?? "GET").toUpperCase();
  const csrfToken = !["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)
    ? await getCsrfToken()
    : undefined;
  const headers = {
    "Content-Type": "application/json",
    ...(init?.headers ?? {}),
    ...(csrfToken && !["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)
      ? { "X-XSRF-TOKEN": csrfToken }
      : {}),
  };
  try {
    res = await fetch(`${getApiBaseUrl()}${path}`, {
      ...init,
      credentials: "include",
      headers,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      if (typeof window !== "undefined" && window.location.pathname !== "/network-error") {
        const returnTo = window.location.pathname + window.location.search + window.location.hash;
        const errorPage = new URL("/network-error", window.location.origin);
        errorPage.searchParams.set("returnTo", returnTo);
        window.location.assign(errorPage.toString());
      }
      throw new Error(
        `Could not reach the Mark40 backend at ${getApiBaseUrl()}. Make sure Spring Boot is running and the frontend API URL and CORS settings are correct.`,
      );
    }
    throw error;
  }

  if (!res.ok) {
    throw new ApiError(res.status, await parseError(res));
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const body = await res.text();
  if (!body.trim()) {
    // Some nullable Spring endpoints (such as latest learning plan) return 200
    // with an empty body when there is no resource yet.
    return null as T;
  }

  try {
    return JSON.parse(body) as T;
  } catch {
    throw new Error(`The server returned an invalid response (${res.status}).`);
  }
}

export const api = {
  me: () => apiFetch<User>("/api/auth/me"),
  logout: () =>
    apiFetch<void>("/api/auth/logout", {
      method: "POST",
    }),

  listRepos: (refresh = true) =>
    apiFetch<Repository[]>(`/api/repos?refresh=${refresh}`),
  searchRepos: (query: string) =>
    apiFetch<RepositorySearchResult[]>(`/api/repos/search?q=${encodeURIComponent(query)}`),
  importRepo: (fullName: string) =>
    apiFetch<Repository>("/api/repos/import", {
      method: "POST",
      body: JSON.stringify({ fullName }),
    }),
  getRepo: (id: string) => apiFetch<Repository>(`/api/repos/${id}`),
  startIndex: (id: string) =>
    apiFetch<Repository>(`/api/repos/${id}/index`, { method: "POST" }),
  indexStatus: (id: string) =>
    apiFetch<IndexStatusResponse>(`/api/repos/${id}/status`),
  latestLearningPlan: (repoId: string) =>
    apiFetch<LearningPlan | null>(`/api/repos/${repoId}/learning-plan`),
  createLearningPlan: (repoId: string, goal: string, experienceLevel: LearningPlan["experienceLevel"]) =>
    apiFetch<LearningPlan>(`/api/repos/${repoId}/learning-plan`, {
      method: "POST",
      body: JSON.stringify({ goal, experienceLevel }),
    }),
  recommendedVideos: (repoId: string, refresh = false) =>
    apiFetch<VideoRecommendations>(`/api/repos/${repoId}/videos?refresh=${refresh}`),
  learningProgress: (planId: string) =>
    apiFetch<LearningProgress[]>(`/api/learning-plans/${planId}/progress`),
  updateLearningProgress: (planId: string, moduleIndex: number, completed: boolean) =>
    apiFetch<LearningProgress>(`/api/learning-plans/${planId}/progress/${moduleIndex}`, {
      method: "PUT",
      body: JSON.stringify({ completed }),
    }),
  codeProposals: (repoId: string) =>
    apiFetch<CodeProposal[]>(`/api/repos/${repoId}/code-proposals`),
  createCodeProposal: (repoId: string, task: string) =>
    apiFetch<CodeProposal>(`/api/repos/${repoId}/code-proposals`, {
      method: "POST",
      body: JSON.stringify({ task }),
    }),
   createSession: (repositoryId: string, title?: string) =>
    apiFetch<ChatSession>("/api/chat/sessions", {
      method: "POST",
      body: JSON.stringify({ repositoryId, title }),
    }),
  listSessions: (repositoryId: string) =>
    apiFetch<ChatSession[]>(
      `/api/chat/sessions?repositoryId=${encodeURIComponent(repositoryId)}`
    ),
  getMessages: (sessionId: string) =>
    apiFetch<ChatMessage[]>(`/api/chat/sessions/${sessionId}`),
};
