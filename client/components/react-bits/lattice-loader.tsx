"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Lattice-style assistant status with elapsed time. */
export function LatticeLoader({ className, label = "Mark40 is thinking" }: { className?: string; label?: string }) {
  const startedAt = useRef(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    startedAt.current = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const timeLabel = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  return (
    <div className={cn("inline-flex items-center gap-3", className)} role="status" aria-label={label}>
      <span className="lattice-loader-grid" aria-hidden="true">
        {Array.from({ length: 15 }, (_, index) => <span key={index} className="lattice-loader-cell" style={{ animationDelay: `${((index % 5) + Math.floor(index / 5)) * 55}ms` }} />)}
      </span>
      <span className="text-xs tabular-nums text-muted-foreground">{label} <span aria-hidden="true" className="ml-1 opacity-70">{timeLabel}</span></span>
    </div>
  );
}
