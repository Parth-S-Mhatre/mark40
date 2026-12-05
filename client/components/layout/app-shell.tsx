"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, User as UserIcon, X } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { useLogout } from "@/hooks/use-auth";
import { dashboardNavGroups } from "@/lib/dashboard-nav";
import type { User } from "@/lib/api";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col", className)} aria-label="Mark40">
      <span className="text-lg font-bold tracking-[0.18em] text-[#17191d] dark:text-white">MARK40</span>
      <span className="mt-0.5 font-mono text-[9px] font-medium tracking-[0.2em] text-blue-400">CODE INTELLIGENCE</span>
    </div>
  );
}

function UserAvatar({ user, className }: { user?: User; className?: string }) {
  return (
    <Avatar className={cn("size-11 border border-black/[0.08]", className)}>
      <AvatarImage
        src={user?.avatarUrl ?? undefined}
        alt={user?.githubUsername ?? "User"}
      />
      <AvatarFallback className="bg-muted text-foreground">
        <UserIcon className="size-5" />
      </AvatarFallback>
    </Avatar>
  );
}

export function AppShell({
  children,
  user,
  hideWorkspaceHeader = false,
  title,
  description,
  actions,
  fullBleed = false,
}: {
  children: ReactNode;
  user?: User;
  hideWorkspaceHeader?: boolean;
  title?: string;
  description?: string;
  actions?: ReactNode;
  fullBleed?: boolean;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const logout = useLogout();
  const displayName = user?.displayName || user?.githubUsername || "Developer";

  return (
    <div className={cn("ios-app flex overflow-x-hidden bg-background text-foreground", fullBleed ? "h-dvh overflow-y-hidden" : "min-h-svh")}>
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[17rem] flex-col border-r border-black/[0.08] bg-white px-5 transition-transform duration-300 dark:border-white/[0.08] dark:bg-black lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-24 items-center justify-between px-2">
          <BrandMark />
          <Button
            variant="ghost"
            size="icon"
            className="text-slate-500 hover:bg-black/[0.05] hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white lg:hidden"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X />
          </Button>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 pt-5">
          {dashboardNavGroups.map((group) => (
            <section key={group.label} className="mb-8">
              <h2 className="mb-3 px-3 text-sm font-semibold text-slate-500 dark:text-zinc-400">
                {group.label}
              </h2>
              <div className="space-y-1">
                {group.items.map(({ href, label, icon: Icon }) => {
                  const isActive =
                    pathname === href || pathname.startsWith(`${href}/`);

                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-3 text-base font-medium transition-colors",
                        isActive
                          ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                          : "text-slate-700 hover:bg-black/[0.05] hover:text-slate-950 dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white",
                      )}
                    >
                      <Icon className="size-5" />
                      <span>{label}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>

        <div className="-mx-5 mt-auto border-t border-black/[0.08] px-5 py-4 dark:border-white/[0.08]">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar user={user} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold leading-tight text-slate-900 dark:text-zinc-100">{displayName}</p>
              <p className="mt-1 truncate text-base leading-tight text-slate-500 dark:text-zinc-400">
                {user?.githubUsername ? `@${user.githubUsername}` : "GitHub User"}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 shrink-0 text-slate-500 hover:bg-black/[0.05] hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
              title="Log out"
              aria-label="Log out"
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </aside>

      <main className={cn("relative flex min-w-0 flex-1 flex-col overflow-x-hidden bg-background", fullBleed ? "h-full min-h-0 overflow-y-hidden" : "min-h-svh")}>
        <Button
          variant="ghost"
          size="icon"
          className="absolute left-4 top-4 z-30 text-[#6e7076] hover:bg-black/[0.05] hover:text-[#1d1d1f] lg:hidden"
          aria-label="Open navigation menu"
          onClick={() => setSidebarOpen(true)}
        >
          <Menu />
        </Button>
        {!hideWorkspaceHeader && <header className="sticky top-0 z-30 flex min-h-[4.5rem] shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-black/[0.08] bg-background/90 px-4 py-2 pl-14 backdrop-blur-xl dark:border-white/[0.08] dark:bg-black/90 sm:flex-nowrap sm:gap-4 sm:px-7 sm:py-0 sm:pl-20 lg:px-9">
          <div className={cn("min-w-0", actions ? "w-full sm:w-auto sm:flex-1" : "flex-1")}>
            {title ? (
              <>
                <p className="truncate text-sm font-semibold text-[#252629] dark:text-zinc-100">{title}</p>
                {description && <p className="mt-0.5 truncate text-xs text-[#6e7076] dark:text-zinc-400">{description}</p>}
              </>
            ) : (
              <div className="text-sm text-[#6e7076] dark:text-zinc-400">Workspace <span className="px-2 text-[#c4c5ca] dark:text-zinc-600">/</span><span className="font-medium text-[#252629] dark:text-zinc-100">{pathname.startsWith("/repositories") ? "Repositories" : pathname.startsWith("/settings") ? "Settings" : "Overview"}</span></div>
            )}
          </div>
          <div className={cn("flex max-w-full flex-wrap items-center gap-2 sm:gap-3", actions && "ml-auto sm:ml-0")}>
            {actions}
            <ModeToggle />
            <div className="hidden text-right sm:block"><p className="text-sm font-medium text-[#252629]">{displayName}</p><p className="text-xs text-[#868890]">GitHub connected</p></div>
            <UserAvatar user={user} className="hidden sm:flex" />
          </div>
        </header>}
        <div className={cn("min-h-0 min-w-0 flex-1 overflow-x-hidden", fullBleed ? "overflow-y-hidden p-0" : "overflow-y-auto p-4 sm:p-8 lg:p-10")}>
          <div key={pathname} className={cn("ios-page-enter min-h-0", fullBleed && "flex h-full flex-col")}>{children}</div>
        </div>
      </main>
    </div>
  );
}
