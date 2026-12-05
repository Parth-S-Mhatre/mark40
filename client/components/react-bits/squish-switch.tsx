"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export function SquishSwitch({
  checked,
  onChange,
  ariaLabel,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
  className?: string;
}) {
  const [squish, setSquish] = useState(1);
  const [position, setPosition] = useState(checked ? 1 : 0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ startX: 0, startPosition: 0, moved: false, suppressClick: false });

  useEffect(() => { if (!drag.current.moved) setPosition(checked ? 1 : 0); }, [checked]);

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    drag.current = { startX: event.clientX, startPosition: checked ? 1 : 0, moved: false, suppressClick: false };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.buttons !== 1) return;
    const delta = event.clientX - drag.current.startX;
    if (Math.abs(delta) > 4) drag.current.moved = true;
    if (!drag.current.moved) return;
    const progress = Math.max(0, Math.min(1, drag.current.startPosition + delta / 20));
    setPosition(progress);
    setSquish(Math.min(1.32, 1 + Math.abs(event.movementX) / 100));
  }

  function endDrag() {
    setDragging(false);
    setSquish(1);
    if (!drag.current.moved) return;
    drag.current.suppressClick = true;
    const next = position >= 0.5;
    setPosition(next ? 1 : 0);
    onChange(next);
  }

  function clickSwitch() {
    if (drag.current.suppressClick) {
      drag.current.suppressClick = false;
      drag.current.moved = false;
      return;
    }
    onChange(!checked);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={clickSwitch}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={() => { setDragging(false); setSquish(1); setPosition(checked ? 1 : 0); }}
      className={cn("squish-switch", className)}
      data-checked={checked ? "true" : "false"}
      data-dragging={dragging ? "true" : "false"}
      style={{ "--switch-squish": squish, "--switch-offset": `${position * 20}px` } as CSSProperties}
    >
      <span className="squish-switch-thumb" aria-hidden="true">{checked ? <Moon className="size-3" /> : <Sun className="size-3" />}</span>
    </button>
  );
}
