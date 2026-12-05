"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const GLYPHS = " .,:-=+*#%@";

/** An ambient, pointer-aware ASCII gradient inspired by React Bits. */
export function GradientAscii({ className, cellSize = 15, monochrome = false }: { className?: string; cellSize?: number; monochrome?: boolean }) {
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
    let dark = document.documentElement.classList.contains("dark");
    let pointer = { x: 0.72, y: 0.46, active: false };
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
      context.font = `${Math.max(9, cellSize - 2)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      context.textBaseline = "middle";
      const cols = Math.ceil(width / cellSize);
      const rows = Math.ceil(height / (cellSize * 1.25));
      const t = time;
      const centerX = pointer.active ? pointer.x : 0.68;
      const centerY = pointer.active ? pointer.y : 0.53;
      const colors = monochrome
        ? dark ? [[54, 54, 54], [164, 164, 164], [248, 248, 248]] : [[88, 88, 88], [150, 150, 150], [238, 238, 238]]
        : dark ? [[22, 54, 114], [24, 123, 226], [108, 205, 255]] : [[119, 165, 235], [42, 119, 214], [31, 94, 173]];

      for (let row = 0; row < rows; row++) {
        const y = (row + 0.5) * height / rows;
        for (let col = 0; col < cols; col++) {
          const x = (col + 0.5) * width / cols;
          const nx = x / width;
          const ny = y / height;
          const drift = Math.sin(nx * 8 + ny * 4 + t) * 0.025;
          const dx = (nx - centerX) / 0.56;
          const dy = (ny - centerY + drift) / 0.42;
          const glow = Math.exp(-(dx * dx + dy * dy) * 1.8);
          const horizon = Math.exp(-Math.pow((ny - 0.78 + Math.sin(nx * 5 + t) * 0.025) * 4.2, 2)) * 0.42;
          // Keep a faint field of glyphs across the full canvas in monochrome
          // mode. Without it, the glow gathers behind the hero artwork and is
          // hidden by that card's opaque surface, leaving the rest of the page
          // looking like it has no background effect.
          const ambient = monochrome
            ? 0.16 + (Math.sin(nx * 13 + ny * 17 + t * 0.2) + 1) * 0.035
            : 0;
          const strength = Math.min(1, ambient + glow * 0.8 + horizon + Math.max(0, Math.sin(nx * 10 - ny * 7 + t * 0.35)) * 0.08);
          if (strength < (monochrome ? 0.12 : 0.15)) continue;

          const index = Math.min(GLYPHS.length - 1, Math.floor(strength * (GLYPHS.length - 1)));
          const blend = Math.min(1, strength * 1.25);
          const low = colors[0];
          const high = colors[blend > 0.58 ? 2 : 1];
          const localBlend = blend > 0.58 ? (blend - 0.58) / 0.42 : blend / 0.58;
          const rgb = low.map((value, channel) => Math.round(value + (high[channel] - value) * localBlend));
          const alpha = monochrome
            ? Math.min(0.68, 0.2 + strength * 0.48)
            : Math.min(0.76, strength * 0.72);
          context.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
          context.fillText(GLYPHS[index], col * width / cols, y);
        }
      }
      if (!reducedMotion.matches && visible) {
        time += 0.018;
        frame = window.requestAnimationFrame(draw);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer = {
        x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
        active: event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom,
      };
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      window.cancelAnimationFrame(frame);
      if (visible && !reducedMotion.matches) frame = window.requestAnimationFrame(draw);
    });
    const themeObserver = new MutationObserver(() => {
      dark = document.documentElement.classList.contains("dark");
      draw(performance.now());
    });
    observer.observe(canvas);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    resize();
    if (!reducedMotion.matches) frame = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      observer.disconnect();
      themeObserver.disconnect();
    };
  }, [cellSize, monochrome]);

  return <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}><canvas ref={canvasRef} className="size-full" /></div>;
}
