"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Small, one-time pointer dodge for a primary action; keyboard and touch stay still. */
export function DodgeField({
  children,
  className,
  fieldHeight = 76,
  reach = 20,
  radius = 105,
  patience = 2,
}: {
  children: ReactNode;
  className?: string;
  fieldHeight?: number;
  reach?: number;
  radius?: number;
  patience?: number;
}) {
  const targetRef = useRef<HTMLDivElement>(null);
  const dodgeCount = useRef(0);
  const coolingDown = useRef(false);
  const [gaveIn, setGaveIn] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (gaveIn || event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = targetRef.current;
    if (!target) return;
    const bounds = target.getBoundingClientRect();
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    const dy = event.clientY - (bounds.top + bounds.height / 2);
    const distance = Math.hypot(dx, dy);
    if (distance > radius || coolingDown.current) return;

    coolingDown.current = true;
    window.setTimeout(() => { coolingDown.current = false; }, 380);
    dodgeCount.current += 1;
    if (dodgeCount.current >= patience) {
      setGaveIn(true);
      setOffset({ x: 0, y: 0 });
      return;
    }

    const safeDistance = distance || 1;
    setOffset({ x: Math.max(-reach, Math.min(reach, -(dx / safeDistance) * reach)), y: Math.max(-10, Math.min(10, -(dy / safeDistance) * 10)) });
  }

  return (
    <div
      className={cn("relative flex w-full items-center justify-center overflow-hidden", className)}
      style={{ minHeight: fieldHeight }}
      onPointerMove={onPointerMove}
      onPointerLeave={() => { if (!gaveIn) setOffset({ x: 0, y: 0 }); }}
      onFocusCapture={() => { setGaveIn(true); setOffset({ x: 0, y: 0 }); }}
      onClickCapture={() => { setGaveIn(true); setOffset({ x: 0, y: 0 }); }}
    >
      <div ref={targetRef} className="dodge-field-target" style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}>
        {children}
      </div>
    </div>
  );
}
