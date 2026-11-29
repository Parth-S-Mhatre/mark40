 export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => [...queryKeys.auth.all, "me"] as const,
  },
  repos: {
    all: ["repos"] as const,
    list: () => [...queryKeys.repos.all, "list"] as const,
    detail: (id: string) => [...queryKeys.repos.all, "detail", id] as const,
    status: (id: string) => [...queryKeys.repos.all, "status", id] as const,
  },
  learning: {
    all: ["learning"] as const,
    plan: (repositoryId: string) => [...queryKeys.learning.all, "plan", repositoryId] as const,
    videos: (repositoryId: string) => [...queryKeys.learning.all, "videos", repositoryId] as const,
    progress: (planId: string) => [...queryKeys.learning.all, "progress", planId] as const,
    proposals: (repositoryId: string) => [...queryKeys.learning.all, "proposals", repositoryId] as const,
  },
  chat: {
    all: ["chat"] as const,
    sessions: (repositoryId: string) =>
      [...queryKeys.chat.all, "sessions", repositoryId] as const,
    messages: (sessionId: string) =>
      [...queryKeys.chat.all, "messages", sessionId] as const,
  },
};
