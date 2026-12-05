"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { ComponentType } from "react";
import Link from "next/link";
import Image from "next/image";
import { useTheme } from "next-themes";
import {
  ArrowRight,
  AudioLines,
  BookOpenText,
  Braces,
  Check,
  Database,
  Menu,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";

import { GitHubIcon } from "@/components/icons/github-icon";
import { LinkedInIcon } from "@/components/icons/linkedin-icon";
import { GradientAscii } from "@/components/effects/gradient-ascii";
import { PatternWaves } from "@/components/effects/pattern-waves";
import GooeyNav from "@/components/landing/gooey-nav";
import { AnswerPreview } from "@/components/landing/product-preview";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { useCurrentUser } from "@/hooks/use-auth";
import { getGithubLoginUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

type GooeyNavProps = {
  items: { label: string; href: string }[];
  initialActiveIndex?: number;
  theme?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  frame?: boolean;
  particleCount?: number;
  spread?: number;
  animationTime?: number;
  timeVariance?: number;
  gooeyness?: number;
  wobble?: number;
  hoverEffect?: boolean;
};

const LandingGooeyNav = GooeyNav as unknown as ComponentType<GooeyNavProps>;

const features = [
  { icon: ShieldCheck, title: "GitHub connection", description: "Connect through GitHub OAuth and bring your repositories into the workspace." },
  { icon: Database, title: "Repository indexing", description: "Turn project files into a searchable workspace, with progress you can follow." },
  { icon: Search, title: "Semantic search", description: "Find relevant code by describing the behavior or idea you are looking for." },
  { icon: Braces, title: "Code grounded answers", description: "Ask questions with repository context behind each response." },
  { icon: AudioLines, title: "Live responses", description: "Follow the answer as it streams, then ask a more specific question." },
  { icon: BookOpenText, title: "Source citations", description: "Trace an explanation back to the files and lines that informed it." },
] as const;

export function LandingPage() {
  const { data: user } = useCurrentUser();
  const { resolvedTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const primaryHref = user ? "/dashboard" : getGithubLoginUrl();
  const primaryLabel = user ? "Open workspace" : "Connect GitHub";
  const navItems = [
    { label: "Features", href: "#features" },
    { label: "Preview", href: "#preview" },
    { label: user ? "Workspace" : "Login", href: user ? "/dashboard" : "/login" },
  ];

  return (
    <main className="relative isolate min-h-svh bg-white text-[#1d1d1f] transition-colors dark:bg-black dark:text-zinc-100">
      <GradientAscii className="fixed inset-0 z-0 opacity-[0.34] dark:opacity-[0.44]" cellSize={17} monochrome />
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-white/[0.08] dark:bg-black/95">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Mark40 home">
            <span className="text-lg font-bold tracking-[0.18em] text-[#17191d] dark:text-white">MARK40</span>
          </Link>

          <div className="hidden md:block">
            <LandingGooeyNav
              items={navItems}
              initialActiveIndex={0}
              theme={resolvedTheme === "light" ? "light" : "dark"}
              size="md"
              frame
              particleCount={15}
              spread={56}
              animationTime={600}
              timeVariance={300}
              gooeyness={0.5}
              wobble={0.5}
              hoverEffect
            />
          </div>

          <div className="hidden items-center gap-3 md:flex"><ModeToggle /><PrimaryLink href={primaryHref} label={primaryLabel} compact /></div>
          <div className="flex items-center gap-2 md:hidden"><ModeToggle /><button type="button" aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="grid size-10 place-items-center rounded-lg border border-slate-200 text-slate-700 dark:border-white/[0.14] dark:text-zinc-200">
            {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button></div>
        </div>
        {mobileMenuOpen && <nav aria-label="Mobile navigation" className="border-t border-slate-200 bg-white px-5 py-4 dark:border-white/[0.1] dark:bg-[#17181b] md:hidden"><div className="mx-auto flex max-w-7xl flex-col gap-1"><a onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-zinc-300 dark:hover:bg-white/[0.06]" href="#features">Features</a><a onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-zinc-300 dark:hover:bg-white/[0.06]" href="#preview">Preview</a><Link onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-zinc-300 dark:hover:bg-white/[0.06]" href={user ? "/dashboard" : "/login"}>{user ? "Workspace" : "Login"}</Link><PrimaryLink href={primaryHref} label={primaryLabel} /></div></nav>}
      </header>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <section className="grid items-center gap-12 py-14 sm:py-20 lg:min-h-[610px] lg:grid-cols-[0.88fr_1.12fr] lg:gap-14 lg:py-16">
          <div className="max-w-xl">
            <p className="mb-5 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-blue-700"><span className="size-1.5 rounded-full bg-blue-600" />YOUR CODEBASE, IN CONTEXT</p>
            <h1 className="landing-display text-balance text-[2.5rem] font-semibold leading-[1.15] tracking-[-0.025em] text-[#11151b] dark:text-zinc-100 sm:text-5xl">Understand your <span className="text-blue-600 dark:text-blue-400">codebase.</span><br />Without the digging.</h1>
            <p className="mt-6 max-w-lg text-pretty text-base leading-7 text-slate-600 dark:text-zinc-400 sm:text-[17px]">Connect your GitHub repository and ask better questions about the code you already own.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3"><PrimaryLink href={primaryHref} label={primaryLabel} /><a href="#preview" onPointerMove={trackActionPointer} className="reactbits-action-button inline-flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 dark:border-white/[0.15] dark:bg-[#1b1c20] dark:text-zinc-100 dark:hover:bg-white/[0.06]"><span>Explore preview</span><ArrowRight data-action-arrow className="size-4" /></a></div>
            <p className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400"><ShieldCheck className="size-3.5 text-slate-400" />GitHub handles sign-in and repository authorization.</p>
            <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-white/[0.1] dark:text-zinc-400"><span className="inline-flex items-center gap-1.5"><CheckMark />Repository context</span><span className="inline-flex items-center gap-1.5"><CheckMark />Source-linked answers</span></div>
          </div>
          <div className="relative isolate grid min-h-[390px] place-items-center overflow-hidden rounded-2xl border border-slate-200 bg-[#f5f7fa] dark:border-white/[0.1] dark:bg-[#0c0d0f] sm:min-h-[480px]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.10),transparent_62%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.16),transparent_62%)]" />
            <Globe />
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 sm:bottom-7 sm:left-7 sm:right-7">
              <div><p className="font-mono text-[10px] uppercase tracking-[0.18em] text-blue-700 dark:text-blue-300">A clearer view</p><p className="mt-1 text-sm font-medium text-slate-800 dark:text-zinc-100">Your code, connected by context.</p></div>
              <span className="rounded-full border border-slate-300/80 bg-white/80 px-3 py-1.5 font-mono text-[10px] text-slate-600 backdrop-blur dark:border-white/15 dark:bg-black/50 dark:text-zinc-300">GITHUB · MARK40</span>
            </div>
          </div>
        </section>

        <section aria-label="A developer at work" className="relative mb-2 grid min-h-[280px] overflow-hidden rounded-2xl bg-slate-900 sm:min-h-[350px] lg:grid-cols-[1fr_0.72fr]">
          <div className="absolute inset-0 lg:relative lg:min-h-[350px]"><Image src="/images/code-workspace.jpg" alt="Developer working at a laptop with source code open" fill sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover object-center opacity-75" /><div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/35 to-black/15 lg:bg-gradient-to-r lg:from-black/65 lg:via-black/15 lg:to-transparent" /></div>
          <div className="relative flex flex-col justify-end p-6 text-white sm:p-9 lg:col-start-2 lg:row-start-1 lg:justify-center"><p className="font-mono text-[10px] uppercase tracking-[0.18em] text-blue-300">The work is already complex</p><h2 className="landing-display mt-3 max-w-lg text-2xl leading-snug sm:text-3xl">Getting oriented shouldn’t be.</h2><p className="mt-3 max-w-md text-sm leading-6 text-white/75">Move from a repository you’ve never seen to a grounded explanation, with the source close at hand.</p></div>
        </section>

        <section id="features" className="scroll-mt-24 border-t border-slate-200 py-16 dark:border-white/[0.1] sm:py-20">
          <div className="mb-8 max-w-2xl"><p className="text-[11px] font-semibold tracking-[0.14em] text-blue-700 dark:text-blue-400">BUILT FOR DEVELOPERS</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-[#14171c] dark:text-zinc-100 sm:text-4xl">The context you need. In one place.</h2><p className="mt-3 text-sm leading-6 text-slate-600 dark:text-zinc-400">Move from an unfamiliar repository to a useful explanation without losing the trail back to the code.</p></div>
          <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/[0.1] dark:bg-[#17181b] sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, description }, index) => <article key={title} className={cn("ios-glass-hover min-h-[150px] border-slate-200 p-5 dark:border-white/[0.1] sm:p-6", index % 3 !== 2 && "lg:border-r", index < 3 && "lg:border-b", index % 2 === 0 && "sm:border-r lg:border-r", index < 4 && "sm:border-b lg:border-b-0", index < 3 && "lg:border-b", index === 3 && "lg:border-b-0")}>
              <span className="grid size-9 place-items-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"><Icon className="size-[18px]" strokeWidth={1.8} /></span><h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-zinc-100">{title}</h3><p className="mt-1.5 max-w-xs text-xs leading-5 text-slate-600 dark:text-zinc-400">{description}</p>
            </article>)}
          </div>
        </section>

        <section id="preview" className="scroll-mt-24 grid items-center gap-10 border-t border-slate-200 py-16 dark:border-white/[0.1] sm:py-20 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
          <div><p className="text-[11px] font-semibold tracking-[0.14em] text-blue-700 dark:text-blue-400">ANSWERS WITH RECEIPTS</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-[#14171c] dark:text-zinc-100 sm:text-4xl">Understand the why. See the source.</h2><p className="mt-4 max-w-md text-sm leading-6 text-slate-600 dark:text-zinc-400">Mark40 connects an explanation to the repository files that support it, so you can verify the answer and keep exploring.</p><div className="mt-6 space-y-3 text-sm text-slate-700 dark:text-zinc-300"><p className="flex items-center gap-2"><CheckMark />Answers grounded in indexed code</p><p className="flex items-center gap-2"><CheckMark />File and line references alongside the response</p></div></div>
          <AnswerPreview />
        </section>

        <section className="relative isolate mb-16 flex flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-slate-100 px-6 py-9 text-[#1d1d1f] dark:bg-[#11151b] dark:text-white sm:flex-row sm:items-center sm:px-9 sm:py-10">
          <div className="relative z-10 max-w-xl"><p className="text-[10px] font-semibold tracking-[0.16em] text-blue-700 dark:text-blue-300">READY WHEN YOU ARE</p><h2 className="mt-2 text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">Your codebase deserves better context.</h2><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Connect your repository, explore your project and understand your code with Mark40.</p></div>
          <div className="relative z-10"><PrimaryLink href={primaryHref} label={primaryLabel} light /></div>
        </section>
      </div>

      <footer className="relative isolate overflow-hidden border-t border-slate-200 bg-white dark:border-white/[0.08] dark:bg-black">
        <PatternWaves className="opacity-30 dark:opacity-40" spacing={15} />
        <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-5 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Link href="/" className="flex items-center" aria-label="Mark40 home"><span className="text-sm font-bold tracking-[0.18em] text-[#17191d] dark:text-white">MARK40</span></Link>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-xs text-slate-500 dark:text-zinc-400"><a className="hover:text-slate-900 dark:hover:text-white" href="#features">Features</a><a className="hover:text-slate-900 dark:hover:text-white" href="#preview">Preview</a><Link className="hover:text-slate-900 dark:hover:text-white" href={user ? "/dashboard" : "/login"}>{user ? "Workspace" : "Login"}</Link></nav>
          <div className="flex flex-col gap-2 sm:items-end">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500 dark:text-zinc-400">
              <span>Built by <span className="font-medium text-slate-800 dark:text-zinc-200">Parth Sanjay Mhatre</span></span>
              <span aria-hidden="true" className="hidden h-3.5 w-px bg-slate-300 dark:bg-white/15 sm:block" />
              <a href="https://www.linkedin.com/in/parthmhatre007" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition hover:text-slate-900 dark:hover:text-white"><LinkedInIcon className="size-3.5" />LinkedIn<span className="sr-only"> (opens in a new tab)</span></a>
              <a href="https://github.com/Parth-S-Mhatre" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition hover:text-slate-900 dark:hover:text-white"><GitHubIcon className="size-3.5" />GitHub<span className="sr-only"> (opens in a new tab)</span></a>
            </div>
            <p className="text-[11px] text-slate-400 dark:text-zinc-500">© {new Date().getFullYear()} Mark40</p>
          </div>
        </div>
      </footer>
    </main>
  );
}

function Globe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  useEffect(() => {
    let active = true;
    let globe: { update: (state: { phi: number }) => void; destroy: () => void } | undefined;
    let frame = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    void import("cobe").then(({ default: createGlobe }) => {
      if (!active) return;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let phi = 0;
      globe = createGlobe(canvas, {
        width: 720,
        height: 720,
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
        phi,
        theta: 0.18,
        dark: dark ? 1 : 0,
        diffuse: 1.35,
        mapSamples: 9000,
        mapBrightness: dark ? 5.2 : 3.2,
        baseColor: dark ? [0.06, 0.09, 0.15] : [0.86, 0.90, 0.96],
        markerColor: dark ? [0.25, 0.62, 1] : [0.04, 0.38, 0.82],
        glowColor: dark ? [0.05, 0.12, 0.23] : [0.72, 0.82, 0.94],
        markers: [
          { location: [37.77, -122.42], size: 0.06 },
          { location: [51.51, -0.12], size: 0.06 },
          { location: [19.07, 72.88], size: 0.07 },
          { location: [35.68, 139.69], size: 0.05 },
        ],
        arcs: [
          { from: [37.77, -122.42], to: [51.51, -0.12], color: [0.23, 0.55, 0.98] },
          { from: [51.51, -0.12], to: [19.07, 72.88], color: [0.23, 0.55, 0.98] },
          { from: [19.07, 72.88], to: [35.68, 139.69], color: [0.23, 0.55, 0.98] },
        ],
      });
      if (!reducedMotion) {
        const rotate = () => {
          phi += 0.0012;
          globe?.update({ phi });
          frame = window.requestAnimationFrame(rotate);
        };
        frame = window.requestAnimationFrame(rotate);
      }
    });
    return () => { active = false; window.cancelAnimationFrame(frame); globe?.destroy(); };
  }, [dark]);

  return <div className="relative aspect-square w-[min(90%,470px)]" aria-hidden="true"><canvas ref={canvasRef} className="size-full" /></div>;
}

function PrimaryLink({ href, label, compact = false, light = false }: { href: string; label: string; compact?: boolean; light?: boolean }) {
  return <a href={href} onPointerMove={trackActionPointer} className={cn("reactbits-action-button inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition", compact && "h-9 px-3.5 text-xs", light ? "bg-white text-slate-950 hover:bg-slate-100" : "bg-[#11151b] text-white hover:bg-[#272d36]")}>
    <GitHubIcon className="size-4" /><span>{label}</span><ArrowRight data-action-arrow className="size-3.5 opacity-70" />
  </a>;
}

function trackActionPointer(event: ReactPointerEvent<HTMLAnchorElement>) {
  const bounds = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--action-x", `${event.clientX - bounds.left}px`);
  event.currentTarget.style.setProperty("--action-y", `${event.clientY - bounds.top}px`);
}

function CheckMark() {
  return <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded-full bg-blue-100 text-blue-700"><Check className="size-2.5" /></span>;
}
