"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpenText, Copy, Download, ExternalLink, LoaderCircle, MessageSquare, Play, RefreshCw, Sparkles } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { GradientAscii } from "@/components/effects/gradient-ascii";
import { PatternWaves } from "@/components/effects/pattern-waves";
import { SpringCheck } from "@/components/react-bits/spring-check";
import { RequireAuth } from "@/components/providers/require-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCurrentUser } from "@/hooks/use-auth";
import { useRepository } from "@/hooks/use-repos";
import { api, type CodeProposal, type LearningPlan, type RecommendedVideo } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

const defaultGoal = "Understand this project and learn its key concepts before making a small change.";

export function LearningProjectView({ repoId }: { repoId: string }) {
  return (
    <RequireAuth>
      <LearningProjectContent repoId={repoId} />
    </RequireAuth>
  );
}

function LearningProjectContent({ repoId }: { repoId: string }) {
  const { data: user } = useCurrentUser();
  const queryClient = useQueryClient();
  const repoQuery = useRepository(repoId);
  const repo = repoQuery.data;
  const planQuery = useQuery({
    queryKey: queryKeys.learning.plan(repoId),
    queryFn: () => api.latestLearningPlan(repoId),
    enabled: repo?.indexStatus === "READY",
    refetchInterval: (query) => query.state.data?.status === "GENERATING" ? 1500 : false,
  });
  const [goal, setGoal] = useState(defaultGoal);
  const [experienceLevel, setExperienceLevel] = useState<LearningPlan["experienceLevel"]>("BEGINNER");
  const [codeTask, setCodeTask] = useState("");
  const [videoRefreshError, setVideoRefreshError] = useState<string | null>(null);
  const autoStarted = useRef(false);

  const createPlan = useMutation({
    mutationFn: ({ nextGoal, level }: { nextGoal: string; level: LearningPlan["experienceLevel"] }) =>
      api.createLearningPlan(repoId, nextGoal, level),
    onSuccess: (plan) => {
      queryClient.setQueryData(queryKeys.learning.plan(repoId), plan);
      queryClient.removeQueries({ queryKey: queryKeys.learning.videos(repoId) });
    },
  });

  useEffect(() => {
    if (repo?.indexStatus !== "READY" || !planQuery.isSuccess || planQuery.data
        || createPlan.isPending || autoStarted.current) return;
    autoStarted.current = true;
    createPlan.mutate({ nextGoal: defaultGoal, level: "BEGINNER" });
  }, [repo?.indexStatus, planQuery.isSuccess, planQuery.data, createPlan]);

  const plan = planQuery.data;
  const videosQuery = useQuery({
    queryKey: queryKeys.learning.videos(repoId),
    queryFn: () => api.recommendedVideos(repoId),
    enabled: plan?.status === "READY",
    staleTime: 10 * 60_000,
  });
  const progressQuery = useQuery({
    queryKey: queryKeys.learning.progress(plan?.id ?? ""),
    queryFn: () => api.learningProgress(plan!.id),
    enabled: plan?.status === "READY",
  });
  const updateProgress = useMutation({
    mutationFn: ({ moduleIndex, completed }: { moduleIndex: number; completed: boolean }) =>
      api.updateLearningProgress(plan!.id, moduleIndex, completed),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.learning.progress(plan!.id), (current: typeof progressQuery.data = []) => {
        const byIndex = new Map(current.map((item) => [item.moduleIndex, item]));
        byIndex.set(updated.moduleIndex, updated);
        return [...byIndex.values()].sort((left, right) => left.moduleIndex - right.moduleIndex);
      });
    },
  });
  const proposalsQuery = useQuery({
    queryKey: queryKeys.learning.proposals(repoId),
    queryFn: () => api.codeProposals(repoId),
    enabled: repo?.indexStatus === "READY",
    refetchInterval: (query) => query.state.data?.some((proposal) => proposal.status === "GENERATING") ? 1500 : false,
  });
  const createProposal = useMutation({
    mutationFn: (task: string) => api.createCodeProposal(repoId, task),
    onSuccess: (proposal) => {
      queryClient.setQueryData(queryKeys.learning.proposals(repoId), (current: CodeProposal[] = []) =>
        [proposal, ...current.filter((item) => item.id !== proposal.id)].slice(0, 20));
      setCodeTask("");
    },
  });

  const completedIndices = useMemo(
    () => new Set((progressQuery.data ?? []).filter((item) => item.completed).map((item) => item.moduleIndex)),
    [progressQuery.data],
  );
  const videos = videosQuery.data?.videos ?? [];
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const selectedVideo = videos.find((video) => video.videoId === selectedVideoId) ?? videos[0];

  async function refreshVideos() {
    setVideoRefreshError(null);
    try {
      await queryClient.fetchQuery({
        queryKey: queryKeys.learning.videos(repoId),
        queryFn: () => api.recommendedVideos(repoId, true),
        staleTime: 0,
      });
    } catch (error) {
      setVideoRefreshError(error instanceof Error ? error.message : "Could not refresh video recommendations.");
    }
  }

  function generateCustomPlan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!goal.trim()) return;
    autoStarted.current = true;
    createPlan.mutate({ nextGoal: goal.trim(), level: experienceLevel });
  }

  function submitCodeTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!codeTask.trim()) return;
    createProposal.mutate(codeTask.trim());
  }

  if (repoQuery.isLoading) {
    return <AppShell user={user} title="Loading learning project…"><div className="flex-1 animate-pulse p-8" /></AppShell>;
  }
  if (repoQuery.isError || !repo) {
    return <AppShell user={user} title="Learning project unavailable"><div role="alert" className="p-8 text-sm text-rose-300">{repoQuery.error?.message ?? "Repository not found"}</div></AppShell>;
  }

  const progressPercent = plan?.roadmap?.modules.length
    ? Math.round((completedIndices.size / plan.roadmap.modules.length) * 100)
    : 0;

  return (
    <AppShell
      user={user}
      title={repo.fullName}
      description="Repository learning path"
      actions={
        <div className="flex items-center gap-2">
          <Button nativeButton={false} variant="outline" size="sm" render={<Link href={`/chat/${repo.id}`} />}>
            <MessageSquare data-icon="inline-start" />Chat
          </Button>
          <Button nativeButton={false} variant="outline" size="sm" render={<Link href="/repositories" />}>
            <ArrowLeft data-icon="inline-start" />Repos
          </Button>
        </div>
      }
    >
      <main className="mx-auto w-full min-w-0 max-w-6xl space-y-6 py-4 sm:py-6">
        <section className="relative isolate flex flex-col justify-between gap-4 overflow-hidden rounded-2xl sm:flex-row sm:items-end">
          <GradientAscii className="left-auto w-2/3 opacity-25 dark:opacity-40" cellSize={18} />
          <div className="relative z-10">
            <p className="font-mono text-[11px] tracking-[0.16em] text-blue-400">LEARNING PROJECT</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-100">Understand {repo.name}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">{repo.description || "Build a clear mental model of this repository, then learn by making a small, grounded change."}</p>
          </div>
          {repo.indexStatus === "READY" && repo.htmlUrl && (
            <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className="relative z-10 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-[#1d1d1f] dark:text-zinc-400 dark:hover:text-white">
              View on GitHub <ExternalLink className="size-4" />
            </a>
          )}
        </section>

        {repo.indexStatus !== "READY" ? (
          <Card className="border-white/[0.08] bg-[#101012] text-zinc-100">
            <CardContent className="flex items-center gap-4 p-6">
              {repo.indexStatus === "FAILED" ? <Sparkles className="size-5 text-rose-300" /> : <LoaderCircle className="size-5 animate-spin text-blue-400" />}
              <div>
                <p className="font-medium">{repo.indexStatus === "FAILED" ? "Repository indexing failed" : "Preparing your learning project"}</p>
                <p className="mt-1 text-sm text-zinc-400">{repo.indexStatus === "FAILED" ? repo.errorMessage || "Return to repositories and retry indexing." : `${repo.filesProcessed} of ${repo.filesTotal} files indexed. Your roadmap will start when indexing completes.`}</p>
              </div>
            </CardContent>
          </Card>
        ) : planQuery.isLoading || plan?.status === "GENERATING" || createPlan.isPending ? (
          <RoadmapLoadingState />
        ) : plan?.status === "FAILED" ? (
          <Card className="border-rose-400/20 bg-rose-950/20 text-zinc-100">
            <CardContent className="p-6">
              <p className="font-medium text-rose-200">Roadmap generation failed</p>
              <p className="mt-2 text-sm text-zinc-400">{plan.errorMessage || "The model could not create a cited roadmap."}</p>
              <Button className="mt-4 rounded-xl" onClick={() => createPlan.mutate({ nextGoal: plan.goal, level: plan.experienceLevel })} disabled={createPlan.isPending}>Try again</Button>
            </CardContent>
          </Card>
        ) : createPlan.isError ? (
          <Card className="border-rose-400/20 bg-rose-950/20 text-zinc-100">
            <CardContent className="p-6">
              <p className="font-medium text-rose-200">Could not start roadmap generation</p>
              <p className="mt-2 text-sm text-zinc-400">{createPlan.error.message}</p>
              <Button className="mt-4 rounded-xl" onClick={() => createPlan.mutate({ nextGoal: goal, level: experienceLevel })}>Try again</Button>
            </CardContent>
          </Card>
        ) : plan?.roadmap ? (
          <>
            <Card className="relative isolate overflow-hidden border-white/[0.08] bg-[#101012] text-zinc-100">
              <PatternWaves className="opacity-35" />
              <CardHeader className="relative z-10 flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-xl">Project overview</CardTitle>
                  <p className="reading-copy mt-3 max-w-4xl text-zinc-300">{plan.roadmap.projectSummary}</p>
                </div>
                <span className="shrink-0 rounded-full border border-white/[0.1] px-3 py-1 text-xs text-zinc-400">{progressPercent}% complete</span>
              </CardHeader>
              <CardContent className="relative z-10 pb-6">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                  <div className="h-full rounded-full bg-blue-500 transition-[width] duration-500 ease-out" style={{ width: `${progressPercent}%` }} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {plan.roadmap.concepts.map((concept) => <span key={concept} className="rounded-full border border-blue-300/15 bg-blue-400/[0.08] px-3 py-1 text-xs text-blue-200">{concept}</span>)}
                </div>
              </CardContent>
            </Card>

            <section className="space-y-4" aria-labelledby="roadmap-heading">
              <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end sm:gap-4">
                <div><p className="font-mono text-[11px] tracking-[0.16em] text-blue-400">YOUR NEXT STEPS</p><h2 id="roadmap-heading" className="mt-1 text-xl font-semibold text-zinc-100">Learning roadmap</h2></div>
                <span className="text-sm text-zinc-500">{completedIndices.size} of {plan.roadmap.modules.length} complete</span>
              </div>
              <div className="space-y-3">
                {plan.roadmap.modules.map((module, index) => {
                  const completed = completedIndices.has(index);
                  return (
                    <Card key={`${index}-${module.title}`} className="border-white/[0.08] bg-[#101012] text-zinc-100 transition duration-300 hover:border-blue-400/20">
                      <CardContent className="p-5 sm:p-6">
                        <div className="flex items-start gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-medium text-blue-300">MODULE {String(index + 1).padStart(2, "0")}</span>
                              <span className="text-xs text-zinc-500">{module.difficulty} · {module.estimatedMinutes} min</span>
                            </div>
                            <h3 className="mt-2 text-lg font-semibold text-zinc-100"><SpringCheck label={module.title} checked={completed} disabled={updateProgress.isPending} onChange={(checked) => updateProgress.mutate({ moduleIndex: index, completed: checked })} /></h3>
                            <p className="reading-copy mt-1 text-zinc-400">{module.objective}</p>
                            <div className="reading-copy mt-4 space-y-4 text-zinc-300">
                              <p className="whitespace-pre-wrap">{module.lesson}</p>
                              <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4"><p className="font-bold text-zinc-100">Try it</p><p className="reading-copy mt-1 whitespace-pre-wrap text-zinc-400">{module.exercise}</p></div>
                              <p><span className="font-medium text-zinc-200">Checkpoint: </span>{module.checkpoint}</p>
                            </div>
                            <div className="mt-4 flex flex-wrap gap-2">
                              {module.citations.map((citation) => (
                                <a key={`${index}-${citation.filePath}`} href={githubFileUrl(repo.htmlUrl, repo.defaultBranch, citation.filePath)} target="_blank" rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] px-3 py-1.5 text-xs text-zinc-700 transition hover:border-blue-400/30 hover:text-[#1d1d1f] dark:text-zinc-300 dark:hover:text-white">
                                  <BookOpenText className="size-3.5" />{citation.filePath}<span className="sr-only"> — {citation.reason}</span>
                                </a>
                              ))}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>

            <section className="space-y-4" aria-labelledby="codegen-heading">
              <div><p className="font-mono text-[11px] tracking-[0.16em] text-blue-400">PRACTICE IN THE REPO</p><h2 id="codegen-heading" className="mt-1 text-xl font-semibold text-zinc-100">Generate a code proposal</h2><p className="reading-copy mt-1 text-zinc-400">Ask for a small change. Mark40 returns a reviewable diff based on indexed files; it never applies the change.</p></div>
              <Card className="border-white/[0.08] bg-[#101012] text-zinc-100">
                <CardContent className="p-5">
                  <form onSubmit={submitCodeTask} className="space-y-3">
                    <textarea value={codeTask} onChange={(event) => setCodeTask(event.target.value)} maxLength={1500} required rows={3}
                      placeholder="For example: Add validation to the signup form and explain the change."
                      className="w-full resize-y rounded-xl border border-white/[0.12] bg-black p-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-blue-500" />
                    {createProposal.isError && <p role="alert" className="text-sm text-rose-300">{createProposal.error.message}</p>}
                    <div className="flex justify-end"><Button type="submit" disabled={createProposal.isPending || !codeTask.trim()} className="rounded-xl bg-blue-600 text-white hover:bg-blue-500"><Sparkles className="size-4" />Generate diff</Button></div>
                  </form>
                </CardContent>
              </Card>

              {(proposalsQuery.data ?? []).map((proposal: CodeProposal) => (
                <Card key={proposal.id} className="border-white/[0.08] bg-[#101012] text-zinc-100">
                  <CardContent className="space-y-4 p-5">
                    <div className="flex min-w-0 flex-col items-start justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0"><h3 className="break-words font-medium">{proposal.title || proposal.task}</h3><p className="mt-1 text-sm text-zinc-400">{proposal.summary || proposal.task}</p></div>
                      <span className="shrink-0 rounded-full border border-white/[0.1] px-2.5 py-1 text-xs text-zinc-400">{proposal.status === "GENERATING" ? "Generating" : proposal.status === "READY" ? "Ready to review" : "Failed"}</span>
                    </div>
                    {proposal.status === "GENERATING" && <div className="flex items-center gap-2 text-sm text-zinc-400"><LoaderCircle className="size-4 animate-spin" />Writing a cited patch from the indexed code…</div>}
                    {proposal.status === "FAILED" && <p className="text-sm text-rose-300">{proposal.errorMessage || "Could not generate this proposal."}</p>}
                    {proposal.status === "READY" && proposal.unifiedDiff && (
                      <>
                        <pre className="max-h-[32rem] overflow-auto rounded-xl border border-white/[0.08] bg-black p-4 text-xs leading-6 text-zinc-200"><code>{proposal.unifiedDiff}</code></pre>
                        <div className="flex flex-wrap gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={() => void navigator.clipboard.writeText(proposal.unifiedDiff || "")}><Copy className="size-4" />Copy diff</Button>
                          <Button type="button" variant="outline" size="sm" onClick={() => downloadDiff(proposal)}><Download className="size-4" />Download patch</Button>
                        </div>
                        <div className="flex flex-wrap gap-2">{proposal.citations.map((citation) => <a key={citation.filePath} href={githubFileUrl(repo.htmlUrl, repo.defaultBranch, citation.filePath)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] px-3 py-1.5 text-xs text-zinc-700 hover:text-[#1d1d1f] dark:text-zinc-300 dark:hover:text-white"><BookOpenText className="size-3.5" />{citation.filePath}</a>)}</div>
                        <p className="text-xs text-zinc-500">Review this patch locally before applying it. Mark40 has not run or applied the change.</p>
                      </>
                    )}
                    {proposal.status === "READY" && !proposal.unifiedDiff && <p className="text-sm text-zinc-400">{proposal.summary} Mark40 could not produce a safe diff from the indexed context.</p>}
                  </CardContent>
                </Card>
              ))}
            </section>

            <section className="space-y-4" aria-labelledby="videos-heading">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
                <div><p className="font-mono text-[11px] tracking-[0.16em] text-blue-400">RELATED WATCHING</p><h2 id="videos-heading" className="mt-1 text-xl font-semibold text-zinc-100">Videos for this codebase</h2></div>
                <Button variant="outline" size="sm" onClick={() => void refreshVideos()} disabled={videosQuery.isFetching}><RefreshCw className={`size-4 ${videosQuery.isFetching ? "animate-spin" : ""}`} />Refresh</Button>
              </div>
              {videoRefreshError && <p role="alert" className="text-sm text-rose-300">{videoRefreshError}</p>}
              {videosQuery.isLoading ? (
                <p className="text-sm text-zinc-400">Finding videos related to the repository concepts…</p>
              ) : videosQuery.isError ? (
                <p role="alert" className="text-sm text-rose-300">{videosQuery.error.message}</p>
              ) : videosQuery.data?.available && selectedVideo ? (
                <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
                  <Card className="overflow-hidden border-white/[0.08] bg-[#101012] text-zinc-100">
                    <div className="aspect-video bg-black">
                      <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(selectedVideo.videoId)}`} title={selectedVideo.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
                    </div>
                    <CardContent className="p-4"><h3 className="font-medium">{selectedVideo.title}</h3><p className="mt-1 text-xs text-zinc-400">{selectedVideo.channelTitle} · {selectedVideo.viewCount.toLocaleString()} views</p></CardContent>
                  </Card>
                  <div className="space-y-2">
                    {videos.map((video: RecommendedVideo) => (
                      <button key={video.videoId} type="button" onClick={() => setSelectedVideoId(video.videoId)} aria-pressed={selectedVideo.videoId === video.videoId}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${selectedVideo.videoId === video.videoId ? "border-blue-400/35 bg-blue-400/[0.08]" : "border-white/[0.08] bg-[#101012] hover:border-white/[0.16]"}`}>
                        <span className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-black">
                          {video.thumbnailUrl && <span aria-hidden="true" className="block size-full bg-cover bg-center" style={{ backgroundImage: `url("${video.thumbnailUrl}")` }} />}
                          <span className="absolute inset-0 grid place-items-center bg-black/25"><Play className="size-5 fill-white text-white" /></span>
                        </span>
                        <span className="min-w-0"><span className="line-clamp-2 text-sm font-medium text-zinc-100">{video.title}</span><span className="mt-1 block truncate text-xs text-zinc-400">{video.channelTitle} · {video.viewCount.toLocaleString()} views</span></span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <Card className="border-white/[0.08] bg-[#101012] text-zinc-400"><CardContent className="p-5 text-sm">{videosQuery.data?.message || "No video recommendations are available yet."}</CardContent></Card>
              )}
            </section>

            <Card className="border-white/[0.08] bg-[#101012] text-zinc-100">
              <CardContent className="p-5 sm:p-6">
                <details>
                  <summary className="cursor-pointer text-sm font-medium">Regenerate this roadmap for a different goal</summary>
                  <form onSubmit={generateCustomPlan} className="mt-4 grid gap-3 sm:grid-cols-[1fr_12rem_auto]">
                    <Input value={goal} onChange={(event) => setGoal(event.target.value)} maxLength={300} required aria-label="Learning goal" className="border-white/[0.12] bg-black text-zinc-100" />
                    <select value={experienceLevel} onChange={(event) => setExperienceLevel(event.target.value as LearningPlan["experienceLevel"])} className="h-10 rounded-xl border border-white/[0.12] bg-black px-3 text-sm text-zinc-100" aria-label="Experience level">
                      <option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Advanced</option>
                    </select>
                    <Button type="submit" disabled={createPlan.isPending} className="rounded-xl">Generate</Button>
                  </form>
                </details>
              </CardContent>
            </Card>
          </>
        ) : planQuery.isError ? (
          <Card className="border-rose-400/20 bg-rose-950/20 text-zinc-100"><CardContent className="p-6"><p role="alert" className="text-sm text-rose-200">{planQuery.error.message}</p><Button className="mt-4" onClick={() => planQuery.refetch()}>Retry</Button></CardContent></Card>
        ) : (
          <Card className="border-white/[0.08] bg-[#101012] text-zinc-100"><CardContent className="p-6 text-sm text-zinc-400">Preparing your first learning roadmap…</CardContent></Card>
        )}
      </main>
    </AppShell>
  );
}

function RoadmapLoadingState() {
  return (
    <section className="space-y-4" role="status" aria-live="polite" aria-label="Generating the repository roadmap">
      <Card className="overflow-hidden border-white/[0.08] bg-[#101012] text-zinc-100">
        <CardContent className="p-5 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-blue-300/15 bg-blue-400/[0.08]">
              <LoaderCircle className="size-5 animate-spin text-blue-300" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] tracking-[0.15em] text-blue-300">READING INDEXED FILES</p>
              <h2 className="mt-1 text-lg font-semibold">Building your project roadmap</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-zinc-400">Mark40 is connecting the repository’s main concepts to a short sequence of lessons and exercises.</p>
            </div>
          </div>
          <div className="roadmap-progress-track mt-6" aria-hidden="true"><span /></div>
        </CardContent>
      </Card>
      <div className="grid gap-3 md:grid-cols-3" aria-hidden="true">
        {["Reading the project", "Grouping core concepts", "Preparing exercises"].map((label, index) => (
          <Card key={label} className="border-white/[0.07] bg-[#0d0e10] text-zinc-100">
            <CardContent className="space-y-3 p-4">
              <p className="text-xs font-medium text-zinc-500">0{index + 1} / {label}</p>
              <div className="h-3 w-4/5 animate-pulse rounded bg-white/[0.08]" />
              <div className="h-2.5 w-full animate-pulse rounded bg-white/[0.05]" />
              <div className="h-2.5 w-2/3 animate-pulse rounded bg-white/[0.05]" />
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

function githubFileUrl(baseUrl: string | null, branch: string, path: string) {
  if (!baseUrl) return "#";
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  return `${baseUrl.replace(/\/$/, "")}/blob/${encodeURIComponent(branch || "main")}/${encodedPath}`;
}

function downloadDiff(proposal: CodeProposal) {
  if (!proposal.unifiedDiff) return;
  const blob = new Blob([proposal.unifiedDiff], { type: "text/x-diff;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${proposal.title || "mark40-proposal"}.patch`.replace(/[^a-zA-Z0-9._-]+/g, "-");
  anchor.click();
  URL.revokeObjectURL(url);
}
