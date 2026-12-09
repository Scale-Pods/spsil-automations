"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { canOpen } from "@/lib/access";
import { useAuth } from "@/lib/auth";
import { Shell } from "./Shell";

/** Public pages render bare; everything else needs a session and gets the dashboard shell. */
const PUBLIC = ["/", "/login"];

export function AppFrame({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { user, ready } = useAuth();
  const isPublic = PUBLIC.includes(path);

  useEffect(() => {
    if (ready && !user && !isPublic) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [ready, user, isPublic, path, router]);

  const blocked = !!user && !isPublic && !canOpen(user.role, path);
  useEffect(() => {
    if (blocked) router.replace("/dashboard");
  }, [blocked, router]);

  if (isPublic) return <>{children}</>;
  const show = ready && !!user && !blocked;
  return (
    <>
      {!show && (
        <div className="flex min-h-screen items-center justify-center" role="status" aria-live="polite">
          <div className="flex items-center gap-3 text-[13px] text-[var(--ink-3)]">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--line)] border-t-[var(--brand)]" />
            {blocked ? "Opening your dashboard…" : "Checking your session…"}
          </div>
        </div>
      )}
      <div hidden={!show}><Shell>{children}</Shell></div>
    </>
  );
}
