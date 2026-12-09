"use client";
/**
 * Demo authentication.
 * Credentials are checked against a local list and the session lives in localStorage, so the
 * client can click through every role. Replace `signIn` / `signOut` / the session read with
 * Supabase Auth (supabase.auth.signInWithPassword, onAuthStateChange) when it is connected,
 * and enforce access with Row Level Security — a client-side guard is not real protection.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Role } from "./types";

export interface SessionUser {
  email: string;
  name: string;
  title: string;
  role: Role;
  /** Data scope: a salesperson sees only their own book, a department head only their own department. */
  owner?: string;
  dept?: string;
}

interface DemoAccount extends SessionUser {
  password: string;
}

export const DEMO_PASSWORD = "Demo@1234";

export const demoAccounts: DemoAccount[] = [
  { email: "master@spsil.demo", name: "Master Admin", title: "Master · access to every module and page", role: "management", password: DEMO_PASSWORD },
  { email: "management@spsil.demo", name: "Management Reviewer", title: "Management · full view", role: "management", password: DEMO_PASSWORD },
  { email: "planner@spsil.demo", name: "PPC Planner", title: "Production planning & control", role: "ppc", password: DEMO_PASSWORD },
  { email: "purchase@spsil.demo", name: "Purchase Head", title: "Authorised purchase approver", role: "purchase", password: DEMO_PASSWORD },
  { email: "finance@spsil.demo", name: "Finance Controller", title: "Audit & commercial review", role: "finance", password: DEMO_PASSWORD },
  { email: "sales@spsil.demo", name: "Rakesh Sharma", title: "Sales executive · own accounts", role: "sales", owner: "R. Sharma", password: DEMO_PASSWORD },
  { email: "sales2@spsil.demo", name: "Anil Sen", title: "Sales executive · own accounts", role: "sales", owner: "A. Sen", password: DEMO_PASSWORD },
  { email: "hr@spsil.demo", name: "HR Business Partner", title: "KRA/KPI & scorecards · all departments", role: "hr", password: DEMO_PASSWORD },
  { email: "prodhead@spsil.demo", name: "GM – Production", title: "Department head · Production", role: "depthead", dept: "Production", password: DEMO_PASSWORD },
];

const KEY = "spsil.session.v1";

interface AuthCtx {
  user: SessionUser | null;
  ready: boolean;
  signIn: (email: string, password: string, remember: boolean) => Promise<{ ok: true } | { ok: false; error: string }>;
  signOut: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

function readSession(): SessionUser | null {
  try {
    const raw = window.localStorage.getItem(KEY) ?? window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const u = JSON.parse(raw) as SessionUser;
    const acc = demoAccounts.find((a) => a.email === u.email);
    if (!acc) return null;
    const { password: _pw, ...rest } = acc; // eslint-disable-line @typescript-eslint/no-unused-vars
    return rest;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser storage after mount
    setUser(readSession());
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setUser(readSession());
    };
    window.addEventListener("storage", onStorage); // keeps tabs in sync (sign out in one = all)
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const signIn: AuthCtx["signIn"] = useCallback(async (email, password, remember) => {
    await new Promise((r) => setTimeout(r, 700)); // simulate network latency
    const acc = demoAccounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!acc || acc.password !== password) return { ok: false, error: "That email and password don't match. Check them and try again." };
    const { password: _pw, ...u } = acc; // eslint-disable-line @typescript-eslint/no-unused-vars
    window.localStorage.removeItem(KEY);
    window.sessionStorage.removeItem(KEY);
    (remember ? window.localStorage : window.sessionStorage).setItem(KEY, JSON.stringify(u));
    setUser(u);
    return { ok: true };
  }, []);

  const signOut = useCallback(() => {
    window.localStorage.removeItem(KEY);
    window.sessionStorage.removeItem(KEY);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, signIn, signOut }), [user, ready, signIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}

/** Only allow same-site relative redirects after sign-in. */
export function safeNext(n: string | null | undefined) {
  return n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/login") ? n : "/dashboard";
}
