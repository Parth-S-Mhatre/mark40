"use client";

import { useMemo, useState } from "react";
import { Database, RefreshCw, Search } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { RepoCard } from "@/components/dashboard/repo-card";
import { AppShell } from "@/components/layout/app-shell";
import { RequireAuth } from "@/components/providers/require-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { useCurrentUser } from "@/hooks/use-auth";
import { useRepositories, useStartIndexing, useSyncRepositories } from "@/hooks/use-repos";
import { api, type Repository, type RepositorySearchResult } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

type VisibilityFilter = "ALL" | "PUBLIC" | "PRIVATE";
type StatusFilter = "ALL" | "READY" | "INDEXING" | "PENDING" | "FAILED";

const EMPTY_REPOSITORIES: Repository[] = [];
const visibilityFilters: { label: string; value: VisibilityFilter }[] = [
  { label: "All", value: "ALL" },
  { label: "Public", value: "PUBLIC" },
  { label: "Private", value: "PRIVATE" },
];
const statusFilters: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "ALL" },
  { label: "Ready", value: "READY" },
  { label: "Indexing", value: "INDEXING" },
  { label: "New", value: "PENDING" },
  { label: "Failed", value: "FAILED" },
];

const indexPriority: Record<Repository["indexStatus"], number> = {
  READY: 0,
  INDEXING: 1,
  PENDING: 2,
  FAILED: 3,
};

export function RepoDashboard() {
  const { data: user } = useCurrentUser();
  const repositories = useRepositories();
  const sync = useSyncRepositories();
  const startIndexing = useStartIndexing();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [githubSearch, setGithubSearch] = useState("");
  const [submittedGithubSearch, setSubmittedGithubSearch] = useState("");
  const [visibility, setVisibility] = useState<VisibilityFilter>("ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const items = repositories.data ?? EMPTY_REPOSITORIES;

  const githubResults = useQuery({
    queryKey: ["repos", "github-search", submittedGithubSearch],
    queryFn: () => api.searchRepos(submittedGithubSearch),
    enabled: submittedGithubSearch.length >= 2,
    staleTime: 60_000,
  });

  const importRepository = useMutation({
    mutationFn: (fullName: string) => api.importRepo(fullName),
    onSuccess: async (repo) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.repos.list() });
      if (repo.indexStatus === "READY" || repo.indexStatus === "INDEXING") {
        router.push(`/learn/${repo.id}`);
      } else {
        startIndexing.mutate(repo.id, { onSuccess: () => router.push(`/learn/${repo.id}`) });
      }
    },
  });
  const readyCount = items.filter((repo) => repo.indexStatus === "READY").length;
  const filtered = useMemo(
    () => items.filter((repo) => {
      const matchesSearch = `${repo.fullName} ${repo.description ?? ""} ${repo.language ?? ""}`
        .toLowerCase().includes(search.trim().toLowerCase());
      const matchesVisibility = visibility === "ALL"
        || (visibility === "PRIVATE" ? repo.isPrivate : !repo.isPrivate);
      const matchesStatus = status === "ALL" || repo.indexStatus === status;
      return matchesSearch && matchesVisibility && matchesStatus;
    }).sort((a, b) => indexPriority[a.indexStatus] - indexPriority[b.indexStatus]),
    [items, search, status, visibility],
  );

  return (
    <RequireAuth>
      <AppShell user={user} hideWorkspaceHeader>
        <div className="mx-auto w-full max-w-none space-y-7">
          <section className="flex flex-col justify-between gap-5 border-b border-black/[0.08] pb-6 pt-10 sm:flex-row sm:items-center sm:pt-0 dark:border-white/[0.08]">
            <div className="flex items-start gap-4">
              <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-lg text-[#1d1d1f] dark:text-white"><Database className="size-5" /></span>
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] dark:text-white">Repositories</h1>
                <p className="mt-1 text-sm text-[#6e7076] dark:text-zinc-400">
                  {repositories.isLoading ? "Loading repositories…" : `${items.length} connected · ${readyCount} ready`}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="relative block w-full sm:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
                <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search repositories…" aria-label="Search repositories" className="h-10 rounded-xl border-black/[0.1] bg-white pl-9 text-[#1d1d1f] placeholder:text-zinc-500 dark:border-white/[0.12] dark:bg-[#19191c] dark:text-zinc-100" />
              </label>
              <Button onClick={() => sync.mutate()} disabled={sync.isPending} variant="outline" className="h-10 rounded-xl border-black/[0.1] bg-white px-4 text-[#252629] hover:bg-black/[0.04] dark:border-white/[0.12] dark:bg-[#19191c] dark:text-zinc-100 dark:hover:bg-white/[0.06]">
                <RefreshCw className={cn("size-4", sync.isPending && "animate-spin")} />
                {sync.isPending ? "Syncing…" : "Sync"}
              </Button>
              <ModeToggle />
            </div>
          </section>

          <section className="space-y-3" aria-label="Search GitHub repositories">
            <div>
              <h2 className="text-lg font-semibold text-[#1d1d1f] dark:text-zinc-100">Find a repository to learn</h2>
              <p className="mt-1 text-sm text-[#6e7076] dark:text-zinc-400">Search repositories your GitHub account can access, then index one to build its learning roadmap.</p>
            </div>
            <form onSubmit={(event) => { event.preventDefault(); setSubmittedGithubSearch(githubSearch.trim()); }} className="flex max-w-2xl gap-2">
              <label className="relative block min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
                <Input value={githubSearch} onChange={(event) => setGithubSearch(event.target.value)} placeholder="Search GitHub by repository name or description…" aria-label="Search GitHub repositories" className="h-11 rounded-xl border-white/[0.12] bg-[#111214] pl-10 text-zinc-100 placeholder:text-zinc-500" />
              </label>
              <Button type="submit" disabled={githubSearch.trim().length < 2} className="rounded-xl bg-blue-600 text-white hover:bg-blue-500">Search</Button>
            </form>
            {submittedGithubSearch.length >= 2 && (
              <Card className="max-w-4xl border-white/[0.08] bg-[#101012]">
                <CardContent className="divide-y divide-white/[0.08] p-0">
                  {githubResults.isLoading ? (
                    <p className="p-4 text-sm text-zinc-400">Searching GitHub…</p>
                  ) : githubResults.isError ? (
                    <p role="alert" className="p-4 text-sm text-rose-300">{githubResults.error.message}</p>
                  ) : githubResults.data?.length ? githubResults.data.map((result: RepositorySearchResult) => (
                    <div key={result.githubRepoId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-zinc-100">{result.fullName}</p>
                        <p className="mt-1 line-clamp-2 text-sm text-zinc-400">{result.description || "No description provided."}</p>
                        <p className="mt-1 text-xs text-zinc-500">{result.language || "Unknown language"} · {result.isPrivate ? "Private" : "Public"}</p>
                      </div>
                      <Button
                        onClick={() => importRepository.mutate(result.fullName)}
                        disabled={importRepository.isPending || startIndexing.isPending}
                        className="shrink-0 rounded-xl bg-blue-600 text-white hover:bg-blue-500"
                      >
                        {importRepository.isPending || startIndexing.isPending ? "Adding and indexing…" : "Add and index"}
                      </Button>
                    </div>
                  )) : (
                    <p className="p-4 text-sm text-zinc-400">No accessible repositories matched this search.</p>
                  )}
                </CardContent>
              </Card>
            )}
          </section>

          <section aria-label="Repository filters" className="flex flex-col justify-between gap-4 border-b border-black/[0.08] pb-5 sm:flex-row sm:items-center dark:border-white/[0.08]">
            <FilterGroup label="Visibility" options={visibilityFilters} value={visibility} onChange={setVisibility} />
            <FilterGroup label="Status" options={statusFilters} value={status} onChange={setStatus} />
          </section>

          {repositories.isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="h-72 animate-pulse rounded-3xl border border-black/[0.07] bg-black/[0.025] dark:border-white/[0.08] dark:bg-white/[0.035]" />)}</div>
          ) : repositories.isError ? (
            <Card className="border-rose-300/30 bg-rose-50 p-8 text-center dark:bg-rose-950/30"><p className="font-medium text-rose-700 dark:text-rose-200">Couldn’t load repositories</p><p className="mt-2 text-sm text-[#6e7076] dark:text-zinc-400">{repositories.error.message}</p><Button variant="outline" className="mt-5" onClick={() => repositories.refetch()}>Try again</Button></Card>
          ) : filtered.length ? (
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{filtered.map((repo) => <RepoCard key={repo.id} repo={repo} />)}</div>
          ) : (
            <div className="rounded-3xl border border-dashed border-black/[0.12] px-6 py-16 text-center dark:border-white/[0.14]">
              <Database className="mx-auto size-8 text-zinc-500" />
              <h2 className="mt-4 font-medium text-[#252629] dark:text-zinc-100">{items.length ? "No matching repositories" : "No repositories connected"}</h2>
              <p className="mt-2 text-sm text-[#6e7076] dark:text-zinc-400">{items.length ? "Adjust your search or filters and try again." : "Sync your GitHub account to load your repositories."}</p>
              {!items.length && <Button onClick={() => sync.mutate()} disabled={sync.isPending} className="mt-5 rounded-xl bg-blue-600 text-white transition duration-150 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400">Sync repositories</Button>}
            </div>
          )}
        </div>
      </AppShell>
    </RequireAuth>
  );
}

function FilterGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`${label} filter`}>
      <span className="mr-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</span>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}
          className={cn("rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors", value === option.value
            ? "border-blue-600/20 bg-blue-600/[0.09] text-blue-800 dark:border-blue-400/30 dark:bg-blue-400/15 dark:text-blue-200"
            : "border-black/[0.12] bg-transparent text-zinc-600 hover:bg-black/[0.04] dark:border-white/[0.12] dark:text-zinc-400 dark:hover:bg-white/[0.06]")}>{option.label}</button>
      ))}
    </div>
  );
}
