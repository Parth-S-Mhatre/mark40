"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { ArrowLeft, ArrowRight, RefreshCw, WifiOff } from "lucide-react";
import { Mark40Icon } from "@/components/icons/mark40-icon";

export default function NetworkErrorPage() {
  function returnToApp() {
    const requestedPath = new URLSearchParams(window.location.search).get("returnTo");
    let target = new URL("/dashboard", window.location.origin);
    if (requestedPath) {
      try {
        const candidate = new URL(requestedPath, window.location.origin);
        if (candidate.origin === window.location.origin) target = candidate;
      } catch {
        // Keep the dashboard destination when the return path is malformed.
      }
    }
    window.location.assign(target.toString());
  }

  return (
    <main className="min-h-svh overflow-hidden bg-[#f7f9fc] text-[#182b49] dark:bg-[#070b12] dark:text-zinc-100">
      <header className="relative z-10 mx-auto flex h-[72px] max-w-[1440px] items-center justify-between border-b border-[#203d65]/10 px-5 dark:border-white/10 sm:px-8 lg:px-12">
        <Link href="/" className="inline-flex items-center gap-3" aria-label="Mark40 home">
          <Mark40Icon className="size-9" />
          <span className="text-[15px] font-bold tracking-[0.12em]">MARK40</span>
        </Link>
        <span className="hidden items-center gap-2 text-xs text-[#60728d] dark:text-zinc-400 sm:inline-flex"><span className="size-2 rounded-full bg-amber-500" />Service connection interrupted</span>
        <span className="inline-flex items-center gap-2 text-[11px] text-[#60728d] dark:text-zinc-400 sm:hidden"><span className="size-2 rounded-full bg-amber-500" />Offline</span>
      </header>

      <section className="mx-auto grid min-h-[calc(100svh-72px)] max-w-[1440px] items-center gap-1 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-4 lg:px-12 lg:py-14">
        <div className="relative z-10 mx-auto w-full max-w-xl lg:mx-0 lg:py-10">
          <div className="mb-6 inline-flex size-12 items-center justify-center rounded-2xl border border-[#234878]/10 bg-white text-[#315a91] shadow-sm dark:border-white/10 dark:bg-white/[0.04] dark:text-blue-300"><WifiOff className="size-5" aria-hidden="true" /></div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#5679a7] dark:text-blue-300">NETWORK ERROR · 01</p>
          <h1 className="mt-4 text-balance text-4xl font-bold leading-[1.15] tracking-[-0.035em] text-[#203f69] dark:text-white sm:text-5xl lg:text-[3.5rem]">We lost the connection.</h1>
          <p className="mt-5 max-w-lg text-pretty text-sm leading-6 text-[#596b83] dark:text-zinc-400 sm:text-base sm:leading-7">Mark40 couldn’t reach the server. Check your internet connection and confirm the backend is running, then try again.</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={returnToApp} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#244a79] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1c3c64] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:bg-blue-600 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-[#070b12]">
              <RefreshCw className="size-4" aria-hidden="true" />Retry connection<ArrowRight className="ml-1 size-4" aria-hidden="true" />
            </button>
            <Link href="/dashboard" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#203d65]/15 bg-white/70 px-5 text-sm font-semibold text-[#314b6d] transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.08]">
              <ArrowLeft className="size-4" aria-hidden="true" />Back to workspace
            </Link>
          </div>
          <p className="mt-6 text-xs leading-5 text-[#78879a] dark:text-zinc-500">Your work is safe. You can return to this page and retry when the service is available.</p>
        </div>

        <div className="relative mx-auto flex w-full max-w-[620px] items-center justify-center lg:max-w-none" aria-label="Decorative globe showing interrupted network routes">
          <div className="absolute aspect-square w-[92%] rounded-full bg-blue-300/20 blur-3xl dark:bg-blue-500/10" />
          <div className="relative aspect-square w-full max-w-[560px]">
            <NetworkGlobe />
            <div className="pointer-events-none absolute inset-x-4 bottom-[10%] flex items-center justify-center gap-2 text-[10px] tracking-wide text-[#6e8098] dark:text-zinc-500 sm:text-xs"><span className="h-px w-8 bg-current opacity-40" /><span>WAITING FOR A STABLE ROUTE</span><span className="h-px w-8 bg-current opacity-40" /></div>
          </div>
        </div>
      </section>
    </main>
  );
}

function NetworkGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  useEffect(() => {
    let active = true;
    let frame = 0;
    let globe: { update: (state: { phi: number }) => void; destroy: () => void } | undefined;
    const canvas = canvasRef.current;
    if (!canvas) return;
    void import("cobe").then(({ default: createGlobe }) => {
      if (!active) return;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let phi = 0;
      globe = createGlobe(canvas, {
        width: 720,
        height: 720,
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
        phi,
        theta: 0.18,
        dark: dark ? 1 : 0,
        diffuse: 1.25,
        mapSamples: 10000,
        mapBrightness: dark ? 4.5 : 3.2,
        baseColor: dark ? [0.07, 0.12, 0.2] : [0.77, 0.84, 0.93],
        markerColor: dark ? [0.34, 0.68, 1] : [0.16, 0.4, 0.72],
        glowColor: dark ? [0.04, 0.1, 0.2] : [0.64, 0.75, 0.88],
        markers: [
          { location: [37.77, -122.42], size: 0.045 },
          { location: [51.51, -0.12], size: 0.045 },
          { location: [19.07, 72.88], size: 0.055 },
          { location: [35.68, 139.69], size: 0.04 },
        ],
        arcs: [
          { from: [37.77, -122.42], to: [51.51, -0.12], color: [0.35, 0.58, 0.84] },
          { from: [51.51, -0.12], to: [19.07, 72.88], color: [0.35, 0.58, 0.84] },
          { from: [19.07, 72.88], to: [35.68, 139.69], color: [0.35, 0.58, 0.84] },
        ],
      });
      if (!reduceMotion) {
        const rotate = () => {
          phi += 0.0009;
          globe?.update({ phi });
          frame = window.requestAnimationFrame(rotate);
        };
        frame = window.requestAnimationFrame(rotate);
      }
    });
    return () => { active = false; window.cancelAnimationFrame(frame); globe?.destroy(); };
  }, [dark]);

  return <canvas ref={canvasRef} aria-hidden="true" className="size-full" />;
}
