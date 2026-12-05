"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** A small animated halftone wave field inspired by React Bits Pattern Waves. */
export function PatternWaves({ className, spacing = 13 }: { className?: string; spacing?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let lastDraw = 0;
    let time = 0;
    let visible = true;
    let pointerX = 0.65;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    };

    const draw = (now: number) => {
      if (now - lastDraw < 32 && !reducedMotion.matches) {
        if (visible) frame = window.requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      context.clearRect(0, 0, width, height);
      const dark = document.documentElement.classList.contains("dark");
      const cols = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);
      const origin = pointerX * width;
      for (let row = 0; row <= rows; row++) {
        const baseY = row * spacing;
        for (let col = 0; col <= cols; col++) {
          const x = col * spacing;
          const waveA = Math.sin(col * 0.16 + row * 0.11 + time) * 8;
          const waveB = Math.sin(col * 0.07 - row * 0.17 - time * 0.72) * 5;
          const cursorLift = Math.exp(-Math.pow((x - origin) / Math.max(100, width * 0.18), 2)) * 7;
          const y = baseY + waveA + waveB - cursorLift;
          const crest = (Math.sin(col * 0.13 + row * 0.15 + time) + 1) * 0.5;
          const edgeFade = Math.min(1, (col + 1) / 8, (cols - col + 1) / 8, (row + 1) / 6, (rows - row + 1) / 6);
          const alpha = (0.1 + crest * 0.32) * edgeFade;
          const radius = 0.65 + crest * 0.7;
          context.beginPath();
          context.arc(x, y, radius, 0, Math.PI * 2);
          context.fillStyle = dark ? `rgba(79, 154, 255, ${alpha})` : `rgba(37, 99, 180, ${alpha * 0.72})`;
          context.fill();
        }
      }
      if (!reducedMotion.matches && visible) {
        time += 0.025;
        frame = window.requestAnimationFrame(draw);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom) {
        pointerX = (event.clientX - rect.left) / rect.width;
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      window.cancelAnimationFrame(frame);
      if (visible && !reducedMotion.matches) frame = window.requestAnimationFrame(draw);
    });
    observer.observe(canvas);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    resize();
    if (!reducedMotion.matches) frame = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      observer.disconnect();
    };
  }, [spacing]);

  return <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}><canvas ref={canvasRef} className="size-full" /></div>;
}
