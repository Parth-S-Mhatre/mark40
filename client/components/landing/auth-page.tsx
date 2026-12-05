"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, ShieldCheck } from "lucide-react";

import { GitHubIcon } from "@/components/icons/github-icon";
import { GradientAscii } from "@/components/effects/gradient-ascii";
import { PatternWaves } from "@/components/effects/pattern-waves";
import { DodgeField } from "@/components/react-bits/dodge-field";
import { BrandMark } from "@/components/layout/app-shell";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCurrentUser } from "@/hooks/use-auth";
import { getGithubLoginUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

export function AuthPage() {
  return <Suspense fallback={<AuthLoading />}><AuthContent /></Suspense>;
}

function AuthLoading() {
  return <div className="ios-app flex min-h-svh items-center justify-center bg-background"><Spinner className="size-8" /></div>;
}

function AuthContent() {
  const params = useSearchParams();
  const router = useRouter();
  const error = params.get("error");
  const next = params.get("next") || "/dashboard";
  const { data: user, isLoading } = useCurrentUser();

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, router, next]);

  if (isLoading) return <AuthLoading />;

  return (
    <main className="ios-app relative flex min-h-svh items-center justify-center overflow-hidden bg-[#f6f7f9] px-4 py-12 text-[#1d1d1f] dark:bg-[#08090b] dark:text-zinc-100 sm:px-8">
      <div className="absolute right-5 top-5 z-10"><ModeToggle /></div>
      <div className="pointer-events-none absolute inset-0 opacity-40" aria-hidden="true">
        <div className="absolute -left-40 top-1/3 size-[28rem] rounded-full bg-blue-600/[0.08] blur-[100px]" />
        <div className="absolute -right-32 bottom-0 size-[24rem] rounded-full bg-cyan-500/[0.05] blur-[100px]" />
      </div>
      <GradientAscii className="opacity-[0.12] dark:opacity-[0.2]" cellSize={18} />

      <section className="relative grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-black/[0.08] bg-white shadow-[0_24px_70px_rgba(15,23,42,0.1)] dark:border-white/[0.09] dark:bg-[#101114] dark:shadow-[0_30px_100px_rgba(0,0,0,0.45)] md:grid-cols-[1.1fr_0.9fr]">
        <div className="relative flex min-h-[390px] flex-col justify-between overflow-hidden border-b border-black/[0.08] p-6 dark:border-white/[0.08] sm:min-h-[430px] sm:p-10 md:border-b-0 md:border-r">
          <PatternWaves className="opacity-45 dark:opacity-30" />
          <div className="relative z-10"><BrandMark className="[&_p:first-child]:text-zinc-100" /></div>
          <div className="relative z-10 mt-8 max-w-md sm:mt-12 md:mt-0">
            <p className="font-mono text-[11px] tracking-[0.16em] text-blue-400">CODE INTELLIGENCE</p>
            <h1 className="mt-4 text-3xl font-semibold leading-[1.08] tracking-[-0.045em] text-[#1d1d1f] dark:text-white sm:text-5xl">Explore your codebase.</h1>
            <p className="mt-5 max-w-sm text-sm leading-6 text-zinc-600 dark:text-zinc-400">Connect GitHub to ask questions about repository files and follow a project learning plan.</p>
          </div>
          <RepositoryMapArt />
          <p className="relative z-10 mt-8 text-xs leading-5 text-zinc-500">GitHub OAuth · Repository access stays with your GitHub permissions.</p>
        </div>

        <div className="flex min-w-0 flex-col justify-center p-6 sm:p-10">
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Sign in</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-white">Continue with GitHub</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">Your first GitHub authorization creates your Mark40 account and connects the repositories you choose to share.</p>

          {error && (
            <Alert variant="destructive" className="mt-6">
              <AlertCircle className="size-4" />
              <AlertTitle>Sign-in didn’t complete</AlertTitle>
              <AlertDescription>{error === "access_denied" ? "GitHub access was declined. Continue with the requested permissions to connect your repositories." : "We couldn’t complete sign-in. Please try again."}</AlertDescription>
            </Alert>
          )}

          <DodgeField className="mt-5" fieldHeight={76} reach={18} radius={112} patience={2}>
            <a href={getGithubLoginUrl()} className={cn(buttonVariants({ variant: "default", size: "lg" }), "h-12 w-full rounded-xl !bg-[#24292f] text-white hover:!bg-[#32383f] dark:!bg-white dark:text-[#111318] dark:hover:!bg-zinc-200")}>
              <GitHubIcon className="size-5" />
              <span>Continue with GitHub</span>
              <ArrowRight className="ml-auto size-4 opacity-60" />
            </a>
          </DodgeField>
          <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-zinc-500"><ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />Authentication is handled by GitHub. Mark40 uses the repository permissions you approve.</p>
        </div>
      </section>
    </main>
  );
}

function RepositoryMapArt() {
  return (
    <svg className="pointer-events-none absolute bottom-10 right-5 hidden h-48 w-64 text-blue-300/75 opacity-75 lg:block sm:right-8 sm:h-56 sm:w-72" viewBox="0 0 288 224" fill="none" aria-hidden="true">
      <path d="M144 44v37M144 81 76 119M144 81l68 38M76 119v39M212 119v39M76 158l68 34M212 158l-68 34" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.5" />
      <rect x="100" y="14" width="88" height="44" rx="12" fill="#171b22" stroke="currentColor" strokeOpacity=".55" />
      <rect x="36" y="101" width="80" height="38" rx="11" fill="#171b22" stroke="currentColor" strokeOpacity=".38" />
      <rect x="172" y="101" width="80" height="38" rx="11" fill="#171b22" stroke="currentColor" strokeOpacity=".38" />
      <rect x="26" y="150" width="100" height="36" rx="10" fill="#171b22" stroke="currentColor" strokeOpacity=".3" />
      <rect x="162" y="150" width="100" height="36" rx="10" fill="#171b22" stroke="currentColor" strokeOpacity=".3" />
      <circle cx="144" cy="36" r="5" fill="#60a5fa" />
      <circle cx="76" cy="120" r="4" fill="#34d399" />
      <circle cx="212" cy="120" r="4" fill="#60a5fa" />
      <path d="M114 35h20M145 35h29M49 120h19M81 120h22M185 120h20M218 120h22M40 168h10M57 168h56M176 168h10M193 168h56" stroke="#a1a1aa" strokeOpacity=".65" strokeLinecap="round" strokeWidth="2" />
      <text x="144" y="73" fill="#71717a" fontSize="9" textAnchor="middle">repository map</text>
    </svg>
  );
}
