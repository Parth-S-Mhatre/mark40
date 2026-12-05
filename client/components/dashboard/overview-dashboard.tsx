"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, CircleAlert, Database, GitBranch, RefreshCw } from "lucide-react";

import { RepoCard } from "@/components/dashboard/repo-card";
import { PatternWaves } from "@/components/effects/pattern-waves";
import { AppShell } from "@/components/layout/app-shell";
import { RequireAuth } from "@/components/providers/require-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/use-auth";
import { useRepositories, useSyncRepositories } from "@/hooks/use-repos";

export function OverviewDashboard() {
  const { data: user } = useCurrentUser();
  const repos = useRepositories();
  const sync = useSyncRepositories();
  const repositories = [...(repos.data ?? [])].sort((a, b) => {
    const priority = { READY: 0, INDEXING: 1, PENDING: 2, FAILED: 3 };
    return priority[a.indexStatus] - priority[b.indexStatus];
  });
  const readyCount = repositories.filter((repo) => repo.indexStatus === "READY").length;
  const indexingCount = repositories.filter((repo) => repo.indexStatus === "INDEXING").length;
  const failedCount = repositories.filter((repo) => repo.indexStatus === "FAILED").length;

  return (
    <RequireAuth>
      <AppShell user={user}>
        <div className="mx-auto w-full max-w-6xl space-y-7">
          <section className="relative isolate overflow-hidden rounded-[26px] border border-black/[0.08] bg-[#f6f8fb] px-6 py-7 shadow-[0_12px_36px_rgba(15,23,42,0.06)] dark:border-white/[0.09] dark:bg-[#101114] dark:shadow-[0_18px_50px_rgba(0,0,0,0.2)] sm:px-9 sm:py-9">
            <div className="pointer-events-none absolute inset-y-0 right-0 w-3/5 opacity-45" aria-hidden="true"><PatternWaves className="opacity-55" /><WorkspaceMap /></div>
            <div className="relative z-10 max-w-xl">
              <p className="font-mono text-[11px] tracking-[0.16em] text-blue-400">WORKSPACE / OVERVIEW</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-[#1d1d1f] dark:text-white sm:text-[2.65rem]">Your repositories</h1>
              <p className="mt-3 max-w-lg text-sm leading-6 text-zinc-400">{user?.githubUsername ? `Connected as @${user.githubUsername}.` : "Your GitHub repositories are connected."} Open an indexed project to ask questions about its code or view its learning plan.</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href="/repositories" className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-500 px-4 text-sm font-medium text-white transition hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
                  Browse repositories <ArrowRight className="size-4" />
                </Link>
                <Button variant="outline" className="h-10 rounded-xl border-black/[0.1] bg-white text-[#252629] hover:bg-black/[0.04] dark:border-white/[0.12] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:bg-white/[0.08] dark:hover:text-white" onClick={() => sync.mutate()} disabled={sync.isPending}>
                  <RefreshCw className={`size-4 ${sync.isPending ? "animate-spin" : ""}`} />{sync.isPending ? "Syncing" : "Sync GitHub"}
                </Button>
              </div>
            </div>
            <div className="relative z-10 mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-black/[0.09] pt-5 text-xs text-zinc-500 dark:border-white/[0.09] dark:text-zinc-400 sm:max-w-xl">
              <span><strong className="mr-1.5 text-[#1d1d1f] dark:text-white">{repos.isLoading ? "—" : repositories.length}</strong>repositories</span>
              <span><strong className="mr-1.5 text-emerald-300">{repos.isLoading ? "—" : readyCount}</strong>indexed</span>
              <span><strong className="mr-1.5 text-blue-300">{repos.isLoading ? "—" : indexingCount}</strong>indexing</span>
            </div>
          </section>

          <section aria-label="Repository status" className="grid gap-3 sm:grid-cols-3">
            <SummaryCard label="Indexed" value={repos.isLoading ? "—" : String(readyCount)} hint="Ready for chat and roadmaps" icon={<Database className="size-4" />} tone="emerald" />
            <SummaryCard label="Indexing" value={repos.isLoading ? "—" : String(indexingCount)} hint="Building searchable code context" icon={<GitBranch className="size-4" />} tone="blue" />
            <SummaryCard label="Needs retry" value={repos.isLoading ? "—" : String(failedCount)} hint="Retry from the repository card" icon={<CircleAlert className="size-4" />} tone="amber" />
          </section>

          <section className="space-y-4">
            <div className="flex items-end justify-between gap-4 border-b border-white/[0.08] pb-3">
              <div>
                <p className="font-mono text-[10px] tracking-[0.15em] text-zinc-500">YOUR PROJECTS</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-zinc-100">Repositories</h2>
              </div>
              <Link href="/repositories" className="text-sm text-zinc-500 transition hover:text-[#1d1d1f] dark:text-zinc-400 dark:hover:text-white">All repositories <ArrowRight className="ml-1 inline size-4" /></Link>
            </div>

            {repos.isLoading ? (
              <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl border border-white/[0.08] bg-white/[0.025]" />)}</div>
            ) : repos.isError ? (
              <Card className="border-rose-300/20 bg-rose-950/20 text-zinc-100"><CardContent className="p-8 text-center"><p className="font-medium">Couldn’t load repositories</p><p className="mt-2 text-sm text-zinc-400">{repos.error.message}</p><Button variant="outline" className="mt-5" onClick={() => repos.refetch()}>Try again</Button></CardContent></Card>
            ) : repositories.length ? (
              <div className="grid gap-4 md:grid-cols-2">{repositories.slice(0, 4).map((repo) => <RepoCard key={repo.id} repo={repo} />)}</div>
            ) : (
              <Card className="border-dashed border-white/[0.12] bg-white/[0.02] text-zinc-100"><CardContent className="flex flex-col items-center py-12 text-center"><Database className="size-8 text-zinc-500" /><h3 className="mt-4 font-medium">No repositories connected</h3><p className="mt-2 max-w-sm text-sm leading-6 text-zinc-400">Sync GitHub to choose a repository, then index its code for chat and a project learning plan.</p><Button className="mt-5 rounded-xl" onClick={() => sync.mutate()} disabled={sync.isPending}><RefreshCw className={`size-4 ${sync.isPending ? "animate-spin" : ""}`} />{sync.isPending ? "Syncing" : "Sync GitHub"}</Button></CardContent></Card>
            )}
          </section>
        </div>
      </AppShell>
    </RequireAuth>
  );
}

function SummaryCard({ label, value, hint, icon, tone }: { label: string; value: string; hint: string; icon: ReactNode; tone: "emerald" | "blue" | "amber" }) {
  const tones = {
    emerald: "text-emerald-300 bg-emerald-300/10",
    blue: "text-blue-300 bg-blue-300/10",
    amber: "text-amber-300 bg-amber-300/10",
  };
  return (
    <Card className="border-white/[0.08] bg-[#101114] text-zinc-100 shadow-none">
      <CardContent className="flex items-start justify-between gap-4 p-4 sm:p-5">
        <div><p className="text-xs font-medium text-zinc-400">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-xs text-zinc-500">{hint}</p></div>
        <span className={`grid size-9 place-items-center rounded-xl ${tones[tone]}`}>{icon}</span>
      </CardContent>
    </Card>
  );
}

function WorkspaceMap() {
  return (
    <svg className="workspace-map-art absolute right-0 top-1/2 h-full max-h-[340px] w-[440px] -translate-y-1/2 sm:right-8 sm:w-[500px]" viewBox="0 0 500 340" fill="none" aria-hidden="true">
      <defs><linearGradient id="map-fade" x1="0" y1="170" x2="500" y2="170" gradientUnits="userSpaceOnUse"><stop stopColor="var(--map-fade-start)" /><stop offset=".42" stopColor="var(--map-fade-start)" stopOpacity=".2" /><stop offset="1" stopColor="var(--map-fade-start)" stopOpacity="0" /></linearGradient></defs>
      <g stroke="#64748b" strokeOpacity=".36" strokeWidth="1.2"><path d="M250 69v57M250 126l-102 53M250 126l102 53M148 179v59M352 179v59M148 238l102 54M352 238l-102 54" /><path d="M250 292V69" strokeDasharray="3 7" /></g>
      <g fill="#111318" stroke="#7aa7df" strokeOpacity=".55"><rect x="195" y="32" width="110" height="46" rx="12" /><rect x="99" y="158" width="98" height="42" rx="11" /><rect x="303" y="158" width="98" height="42" rx="11" /><rect x="101" y="218" width="94" height="40" rx="11" /><rect x="305" y="218" width="94" height="40" rx="11" /></g>
      <g fill="#d4d4d8" fillOpacity=".7"><circle cx="216" cy="55" r="3" /><circle cx="226" cy="55" r="3" /><circle cx="236" cy="55" r="3" /><rect x="253" y="52" width="36" height="5" rx="2.5" /><rect x="115" y="176" width="31" height="5" rx="2.5" /><rect x="152" y="176" width="27" height="5" rx="2.5" /><rect x="319" y="176" width="38" height="5" rx="2.5" /><rect x="363" y="176" width="21" height="5" rx="2.5" /><rect x="116" y="235" width="58" height="5" rx="2.5" /><rect x="319" y="235" width="56" height="5" rx="2.5" /></g>
      <circle cx="250" cy="126" r="6" fill="#60a5fa" /><circle cx="148" cy="179" r="4" fill="#34d399" /><circle cx="352" cy="179" r="4" fill="#60a5fa" />
      <path d="M0 0h500v340H0z" fill="url(#map-fade)" />
    </svg>
  );
}
