import type { ReactNode } from "react";

export function DashboardHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <p className="font-mono text-[11px] tracking-[0.16em] text-blue-600/75 dark:text-blue-400">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f] dark:text-zinc-100">{title}</h1>
        <p className="mt-2 text-sm text-[#6e7076] dark:text-zinc-400">{description}</p>
      </div>
      {action}
    </section>
  );
}
