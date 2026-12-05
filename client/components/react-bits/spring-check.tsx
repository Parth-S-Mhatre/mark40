"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SpringCheck({
  label,
  checked,
  onChange,
  disabled = false,
  className,
  ariaLabel,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("spring-check-row", className)}
      data-checked={checked ? "true" : "false"}
    >
      <span className="spring-check-box" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none"><path d="m4.5 10.2 3.4 3.3 7.7-7.8" /></svg>
      </span>
      <span className="spring-check-label">{label}</span>
    </button>
  );
}
