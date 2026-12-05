"use client";

import { useRef, useState, type FocusEvent } from "react";
import Link from "next/link";

type NavItem = { label: string; href: string };

export function GooeyNav({ items }: { items: NavItem[] }) {
  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [blob, setBlob] = useState({ left: 0, width: 0, visible: false });

  function moveTo(index: number) {
    const nav = navRef.current;
    const item = itemRefs.current[index];
    if (!nav || !item) return;
    const navRect = nav.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    setBlob({ left: itemRect.left - navRect.left, width: itemRect.width, visible: true });
  }

  function onBlur(event: FocusEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setBlob((current) => ({ ...current, visible: false }));
    }
  }

  function renderItem(item: NavItem, index: number) {
    const className = "relative z-10 rounded-full px-4 py-2.5 text-[13px] font-medium text-slate-600 transition-colors hover:text-slate-950 focus-visible:text-slate-950 focus-visible:outline-none dark:text-zinc-300 dark:hover:text-white dark:focus-visible:text-white";
    const shared = {
      ref: (node: HTMLAnchorElement | null) => { itemRefs.current[index] = node; },
      className: `${className} focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background`,
      onMouseEnter: () => moveTo(index),
      onFocus: () => moveTo(index),
    };
    return item.href.startsWith("#")
      ? <a key={item.href} href={item.href} {...shared}>{item.label}</a>
      : <Link key={item.href} href={item.href} {...shared}>{item.label}</Link>;
  }

  return (
    <nav
      ref={navRef}
      aria-label="Main navigation"
      onMouseLeave={() => setBlob((current) => ({ ...current, visible: false }))}
      onBlur={onBlur}
      className="relative hidden items-center gap-1 p-1 md:flex"
    >
      <svg aria-hidden="true" className="pointer-events-none absolute size-0">
        <defs>
          <filter id="mark40-gooey-nav-filter">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 19 -8" result="goo" />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>
      <span
        aria-hidden="true"
        className="gooey-nav-blob"
        data-visible={blob.visible ? "true" : "false"}
        style={{ left: blob.left, width: blob.width }}
      >
        <span className="gooey-nav-blob-core" />
        <span className="gooey-nav-blob-drop gooey-nav-blob-drop-start" />
        <span className="gooey-nav-blob-drop gooey-nav-blob-drop-end" />
      </span>
      {items.map(renderItem)}
    </nav>
  );
}
