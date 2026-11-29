"use client";

import { ArrowUpRight, ShieldCheck, User as UserIcon } from "lucide-react";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { AppShell } from "@/components/layout/app-shell";
import { RequireAuth } from "@/components/providers/require-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/use-auth";

export function SettingsDashboard() {
  const { data: user, isLoading } = useCurrentUser();
  const profileUrl = user?.githubUsername ? `https://github.com/${encodeURIComponent(user.githubUsername)}` : null;

  return (
    <RequireAuth>
      <AppShell user={user}>
        <div className="mx-auto w-full max-w-4xl space-y-7">
          <DashboardHeader eyebrow="ACCOUNT" title="Settings" description="Review the GitHub identity connected to your Mark40 workspace." />

          <Card className="border-white/[0.08] bg-[#101114] text-zinc-100 shadow-none">
            <CardHeader className="border-b border-white/[0.08] p-5 sm:p-6">
              <CardTitle className="text-base">Connected account</CardTitle>
              <CardDescription className="text-zinc-400">Mark40 uses GitHub for sign-in and repository access.</CardDescription>
            </CardHeader>
            <CardContent className="p-5 sm:p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <Avatar className="size-16 border border-white/[0.12]">
                  <AvatarImage src={user?.avatarUrl ?? undefined} alt={user?.githubUsername ? `${user.githubUsername} GitHub avatar` : "GitHub avatar"} />
                  <AvatarFallback className="bg-white/[0.06] text-zinc-300"><UserIcon className="size-6" /></AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-semibold tracking-tight">{isLoading ? "Loading account…" : user?.displayName || user?.githubUsername || "GitHub user"}</p>
                  <p className="mt-1 text-sm text-zinc-400">{user?.githubUsername ? `@${user.githubUsername}` : "GitHub identity"}</p>
                </div>
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-1.5 text-xs font-medium text-emerald-300"><span className="size-1.5 rounded-full bg-emerald-400" />Connected</span>
              </div>

              <dl className="mt-7 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                <DetailRow label="Display name" value={user?.displayName || "Not provided by GitHub"} />
                <DetailRow label="GitHub username" value={user?.githubUsername ? `@${user.githubUsername}` : "Unavailable"} />
                <DetailRow label="GitHub account ID" value={user?.githubId != null ? String(user.githubId) : "Unavailable"} />
                <DetailRow label="Sign-in provider" value="GitHub OAuth" />
                <DetailRow label="Workspace access" value="Connected" />
              </dl>

              <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:flex-row sm:items-center">
                <ShieldCheck className="size-5 shrink-0 text-blue-300" />
                <p className="text-sm leading-6 text-zinc-400">Your repository access follows the permissions granted to Mark40 in GitHub. Change or revoke that access from your GitHub account settings.</p>
                {profileUrl && <a href={profileUrl} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-zinc-700 transition hover:text-[#1d1d1f] dark:text-zinc-200 dark:hover:text-white">GitHub profile <ArrowUpRight className="size-4" /></a>}
              </div>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    </RequireAuth>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return <div className="grid gap-1 py-3 sm:grid-cols-[190px_1fr] sm:gap-4"><dt className="text-xs font-medium text-zinc-500">{label}</dt><dd className="break-all text-sm text-zinc-200">{value}</dd></div>;
}
