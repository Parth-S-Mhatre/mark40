"use client";

import { cn } from "@/lib/utils";

export function LanguageIcon({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-5 w-5", className)}
      {...props}
    >
      <path d="M5 8h14" />
      <path d="M7 16h10" />
      <path d="M5 12h14" />
      <path d="M3 4h18v16H3z" />
    </svg>
  );
}