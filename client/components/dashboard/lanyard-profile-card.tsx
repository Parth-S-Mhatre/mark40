"use client";

import { useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowUpRight } from "lucide-react";

import { GitHubIcon } from "@/components/icons/github-icon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { User } from "@/lib/api";

export function LanyardProfileCard({ user }: { user: User }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const profileUrl = `https://github.com/${encodeURIComponent(user.githubUsername)}`;

  function moveCard(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    setTilt({ x: x * 7, y: y * -5 });
  }

  return (
    <div className="lanyard-stage">
      <div className="lanyard-cord" aria-hidden="true"><span /></div>
      <div className="lanyard-badge-swing">
        <article
          className="lanyard-profile-badge"
          onPointerMove={moveCard}
          onPointerLeave={() => setTilt({ x: 0, y: 0 })}
          style={{ "--lanyard-rotate-x": `${tilt.x}deg`, "--lanyard-rotate-y": `${tilt.y}deg` } as CSSProperties}
          aria-label="Connected GitHub profile"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
            <span className="font-mono text-[10px] font-medium tracking-[0.18em] text-zinc-400">MARK40 · PROFILE</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/[0.08] px-2.5 py-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
              <span className="size-1.5 rounded-full bg-emerald-400" />Connected
            </span>
          </div>
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:gap-6 sm:p-6">
            <Avatar className="size-[76px] shrink-0 border border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.24)]">
              <AvatarImage src={user.avatarUrl ?? undefined} alt={`${user.githubUsername} GitHub avatar`} />
              <AvatarFallback className="bg-blue-500/15 text-xl font-semibold text-blue-800 dark:text-blue-200">{user.githubUsername.slice(0, 1).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-zinc-400">GitHub account</p>
              <h2 className="mt-1 truncate text-xl font-semibold tracking-tight text-foreground">{user.displayName || user.githubUsername}</h2>
              <p className="mt-1 text-sm text-zinc-400">@{user.githubUsername}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-xs text-zinc-300"><GitHubIcon className="size-3.5" />GitHub OAuth</span>
                <a href={profileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-xs text-zinc-300 transition hover:border-blue-300/30 hover:text-white">View profile<ArrowUpRight className="size-3.5" /></a>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 px-5 py-3 text-[10px] text-zinc-500">
            <span>ACCOUNT ID</span><span className="font-mono tabular-nums text-zinc-400">{user.githubId}</span>
          </div>
        </article>
      </div>
    </div>
  );
}
