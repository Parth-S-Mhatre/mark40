"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BookOpenText, Check, ExternalLink, GitBranch, LoaderCircle, MessageSquare, Sparkles } from "lucide-react";

import { IndexStatusBadge } from "@/components/dashboard/repo-status";
import { Button } from "@/components/ui/button";
import { useStartIndexing } from "@/hooks/use-repos";
import type { Repository } from "@/lib/api";
import { getRepoProgress } from "@/hooks/use-repos";

const languageStyles: Record<string, { label: string; color: string; icon: string }> = {
  javascript: { label: "JS", color: "bg-yellow-400 text-zinc-950", icon: "JS" },
  typescript: { label: "TS", color: "bg-blue-500 text-white", icon: "TS" },
  python: { label: "Py", color: "bg-sky-500 text-white", icon: "Py" },
  java: { label: "Java", color: "bg-orange-500 text-white", icon: "J" },
  html: { label: "HTML", color: "bg-orange-600 text-white", icon: "5" },
  css: { label: "CSS", color: "bg-indigo-500 text-white", icon: "#" },
  "jupyter notebook": { label: "Notebook", color: "bg-orange-500 text-white", icon: "J" },
  go: { label: "Go", color: "bg-cyan-500 text-zinc-950", icon: "Go" },
  rust: { label: "Rust", color: "bg-zinc-300 text-zinc-900", icon: "Rs" },
  "c++": { label: "C++", color: "bg-violet-500 text-white", icon: "C+" },
};

function languageStyle(language: string | null) {
  if (!language) return { label: "Code", color: "bg-zinc-700 text-zinc-100", icon: "</>" };
  return languageStyles[language.toLowerCase()] ?? {
    label: language,
    color: "bg-slate-700 text-white",
    icon: language.slice(0, 2).toUpperCase(),
  };
}

export function RepoCard({ repo }: { repo: Repository }) {
  const index = useStartIndexing();
  const router = useRouter();
  const [waitingForIndex, setWaitingForIndex] = useState(false);
  const language = languageStyle(repo.language);
  const progress = getRepoProgress(repo);
  const isIndexing = repo.indexStatus === "INDEXING";
  const isReady = repo.indexStatus === "READY";
  const indexComplete = waitingForIndex && isReady;
  const chromaHue = language.label === "Python" || language.label === "Py" ? 205
    : language.label === "Java" ? 28
      : language.label === "JS" || language.label === "JavaScript" ? 48
        : language.label === "TypeScript" || language.label === "TS" ? 215 : 188;

  function moveChromaSpotlight(event: PointerEvent<HTMLElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--chroma-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--chroma-y", `${event.clientY - bounds.top}px`);
  }

  useEffect(() => {
    if (!waitingForIndex || !isReady) return;
    const timeout = window.setTimeout(() => router.push(`/chat/${repo.id}`), 900);
    return () => window.clearTimeout(timeout);
  }, [waitingForIndex, isReady, repo.id, router]);

  return (
    <article onPointerMove={moveChromaSpotlight} style={{ "--chroma-hue": chromaHue } as CSSProperties} className={`chroma-repo-card group isolate flex min-h-[290px] flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-white text-[#1d1d1f] shadow-[0_8px_24px_rgba(0,0,0,0.05)] transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-blue-500/30 hover:shadow-[0_14px_30px_rgba(0,0,0,0.09)] dark:border-white/[0.08] dark:bg-[#1b1b1e] dark:text-zinc-100 dark:shadow-[0_8px_24px_rgba(0,0,0,0.18)] ${indexComplete ? "repo-index-complete" : ""}`}>
      <header className="relative z-10 flex min-h-[82px] items-start justify-between gap-3 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-xs font-bold shadow-sm ${language.color}`}>{language.icon}</span>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-zinc-500 dark:text-zinc-400">{repo.owner}</p>
            <h2 className="truncate text-base font-semibold tracking-tight text-[#1d1d1f] dark:text-zinc-100" title={repo.name}>{repo.name}</h2>
          </div>
        </div>
        <IndexStatusBadge status={repo.indexStatus} />
      </header>

      <div className="relative z-10 flex-1 border-t border-black/[0.06] px-5 py-4 dark:border-white/[0.07]">
        <p className="line-clamp-2 min-h-10 text-sm leading-5 text-zinc-500 dark:text-zinc-400">{repo.description || "No description provided."}</p>
        {isIndexing ? (
          <div className="mt-4 space-y-2" aria-label={`Indexing progress ${progress}%`}>
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400"><span>{repo.filesProcessed} of {repo.filesTotal} files · {repo.chunkCount} chunks</span><span>{progress}%</span></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><div className="h-full rounded-full bg-blue-500 transition-[width] duration-300 ease-out" style={{ width: `${Math.max(progress, repo.filesTotal ? progress : 8)}%` }} /></div>
          </div>
        ) : null}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] px-2.5 py-1 text-xs text-zinc-500 dark:border-white/[0.08] dark:text-zinc-400"><GitBranch className="size-3" />{repo.defaultBranch || "main"}</span>
          <span className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] px-2.5 py-1 text-xs text-[#333] dark:border-white/[0.08] dark:text-zinc-200"><span className={`grid size-5 place-items-center rounded-full text-[9px] font-bold ${language.color}`}>{language.icon}</span>{language.label}</span>
          {isReady && <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] px-2.5 py-1 text-xs text-zinc-500 dark:border-white/[0.08] dark:text-zinc-400"><Check className="size-3 text-emerald-500" />{repo.chunkCount} chunks</span>}
        </div>
      </div>

      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] px-4 py-3.5 dark:border-white/[0.07] sm:px-5">
        {repo.htmlUrl ? <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition hover:text-[#1d1d1f] dark:text-zinc-300 dark:hover:text-white"><ExternalLink className="size-4" />GitHub</a> : <span />}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {indexComplete ? (
            <span role="status" className="inline-flex h-9 items-center gap-2 rounded-xl bg-emerald-500/15 px-4 text-sm font-medium text-emerald-700 dark:text-emerald-300">
              <Check className="repo-index-check size-4" />Indexed — opening chat
            </span>
          ) : isReady ? (
            <>
              <Button nativeButton={false} variant="outline" render={<Link href={`/learn/${repo.id}`} />} className="h-9 rounded-xl px-3">
                <BookOpenText className="size-4" />Roadmap
              </Button>
              <Button nativeButton={false} render={<Link href={`/chat/${repo.id}`} />} className="h-9 rounded-xl bg-blue-600 px-3 text-white transition duration-150 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400">
                <MessageSquare className="size-4" />Chat<ArrowUpRight className="size-4" />
              </Button>
            </>
          ) : isIndexing ? (
            <Button disabled className="h-9 rounded-xl bg-zinc-200 px-4 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"><LoaderCircle className="size-4 animate-spin" />Indexing</Button>
          ) : (
            <Button onClick={() => index.mutate(repo.id, { onSuccess: () => setWaitingForIndex(true) })} disabled={index.isPending} className="h-9 rounded-xl bg-blue-600 px-4 text-white transition duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] hover:bg-blue-700 active:scale-[0.97] dark:bg-blue-500 dark:hover:bg-blue-400">
              {repo.indexStatus === "FAILED" ? <LoaderCircle className={`size-4 ${index.isPending ? "animate-spin" : ""}`} /> : <Sparkles className="size-4" />}
              {repo.indexStatus === "FAILED" ? "Retry index" : "Index repository"}
            </Button>
          )}
        </div>
      </footer>
    </article>
  );
}
