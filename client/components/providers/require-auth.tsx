import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCurrentUser } from "@/hooks/use-auth";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading, isError } = useCurrentUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <div className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background text-foreground">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(20,184,166,0.09),transparent_45%)]" />
        <div
          className="relative flex flex-col items-center gap-6 rounded-[2rem] border border-border bg-card px-12 py-10 shadow-2xl shadow-black/10 backdrop-blur-xl"
          role="status"
          aria-live="polite"
        >
          <div className="relative flex size-16 items-center justify-center rounded-[1.35rem] border border-border bg-muted shadow-inner">
            <span className="size-3 rounded-full bg-teal-400 shadow-[0_0_18px_rgba(45,212,191,0.7)]" aria-hidden="true" />
            <span className="absolute -right-1 -bottom-1 size-3 rounded-full border-2 border-card bg-teal-400 shadow-[0_0_12px_rgba(45,212,191,0.75)]" />
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="ios-spinner relative size-9" aria-hidden="true">
              {Array.from({ length: 8 }, (_, index) => (
                <span
                  key={index}
                  className="ios-spinner-spoke"
                  style={{
                    transform: `rotate(${index * 45}deg)`,
                    animationDelay: `${index * -0.125}s`,
                  }}
                />
              ))}
            </div>
            <p className="text-sm font-medium tracking-wide text-foreground">
              Loading your workspace
            </p>
            <p className="text-xs text-muted-foreground">Checking your session</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return null;
  }

  return <>{children}</>;
}
