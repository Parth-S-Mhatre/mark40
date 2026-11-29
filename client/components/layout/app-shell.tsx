"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, User as UserIcon, X } from "lucide-react";

import { Mark40Icon } from "@/components/icons/mark40-icon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { useLogout } from "@/hooks/use-auth";
import { dashboardNavGroups } from "@/lib/dashboard-nav";
import type { User } from "@/lib/api";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Mark40Icon className="size-9" />
      <div>
        <p className="text-base font-semibold leading-tight tracking-[0.12em] text-[#1d1d1f]">MARK40</p>
        <p className="mt-1 font-mono text-[9px] tracking-[0.16em] text-blue-600/75">CODE INTELLIGENCE</p>
      </div>
    </div>
  );
}

function UserAvatar({ user }: { user?: User }) {
  return (
    <Avatar className="size-11 border border-black/[0.08]">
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
    <div className="ios-app flex min-h-svh bg-background text-foreground">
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
          "fixed inset-y-0 left-0 z-50 flex w-[17rem] flex-col border-r border-black/[0.06] bg-white/95 px-5 backdrop-blur-2xl transition-transform duration-300 dark:border-white/[0.06] dark:bg-[#080808]/95 lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-24 items-center justify-between px-2">
          <BrandMark />
          <Button
            variant="ghost"
            size="icon"
            className="text-[#6e7076] hover:bg-black/[0.05] hover:text-[#1d1d1f] lg:hidden"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X />
          </Button>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 pt-5">
          {dashboardNavGroups.map((group) => (
            <section key={group.label} className="mb-8">
              <h2 className="mb-3 px-3 text-sm font-semibold text-[#6e7076]">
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
                          ? "bg-blue-600/[0.08] text-blue-700"
                          : "text-[#4b4c50] hover:bg-black/[0.04] hover:text-[#1d1d1f]",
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

        <div className="-mx-5 mt-auto border-t border-black/[0.06] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar user={user} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#1d1d1f]">{displayName}</p>
              <p className="truncate text-sm text-[#6e7076]">
                {user?.githubUsername ? `@${user.githubUsername}` : "GitHub User"}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 shrink-0 text-[#6e7076] hover:bg-black/[0.05] hover:text-[#1d1d1f]"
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

      <main className="relative flex min-h-svh min-w-0 flex-1 flex-col bg-background">
        <Button
          variant="ghost"
          size="icon"
          className="absolute left-4 top-4 z-30 text-[#6e7076] hover:bg-black/[0.05] hover:text-[#1d1d1f] lg:hidden"
          aria-label="Open navigation menu"
          onClick={() => setSidebarOpen(true)}
        >
          <Menu />
        </Button>
        {!hideWorkspaceHeader && <header className="sticky top-0 z-30 flex min-h-[4.5rem] shrink-0 items-center justify-between gap-4 border-b border-black/[0.08] bg-background/90 px-5 pl-16 backdrop-blur-xl dark:border-white/[0.08] dark:bg-black/90 sm:px-7 sm:pl-20 lg:px-9">
          <div className="min-w-0">
            {title ? (
              <>
                <p className="truncate text-sm font-semibold text-[#252629] dark:text-zinc-100">{title}</p>
                {description && <p className="mt-0.5 truncate text-xs text-[#6e7076] dark:text-zinc-400">{description}</p>}
              </>
            ) : (
              <div className="text-sm text-[#6e7076] dark:text-zinc-400">Workspace <span className="px-2 text-[#c4c5ca] dark:text-zinc-600">/</span><span className="font-medium text-[#252629] dark:text-zinc-100">{pathname.startsWith("/repositories") ? "Repositories" : pathname.startsWith("/settings") ? "Settings" : "Overview"}</span></div>
            )}
          </div>
          <div className="flex items-center gap-3">
            {actions}
            <ModeToggle />
            <div className="hidden text-right sm:block"><p className="text-sm font-medium text-[#252629]">{displayName}</p><p className="text-xs text-[#868890]">GitHub connected</p></div>
            <UserAvatar user={user} />
          </div>
        </header>}
        <div className={cn("min-h-0 flex-1 overflow-y-auto", fullBleed ? "p-0" : "p-5 sm:p-8 lg:p-10")}>
          <div key={pathname} className={cn("ios-page-enter", fullBleed && "h-full")}>{children}</div>
        </div>
      </main>
    </div>
  );
}
