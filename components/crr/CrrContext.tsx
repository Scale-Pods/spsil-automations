"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { buildOutreach, buildPrediction, customersSeed, type Outreach, type Prediction } from "@/lib/crr-data";
import type { CrrCustomer } from "@/lib/types";
import { useAuth } from "@/lib/auth";

interface Ctx {
  customers: CrrCustomer[];
  predictions: Prediction[];
  outreach: Outreach[];
  patch: (id: string, p: Partial<CrrCustomer>, text?: string) => void;
  sendNext: (id: string) => void;
  stop: (id: string) => void;
  resume: (id: string) => void;
}
const C = createContext<Ctx | null>(null);

export function CrrProvider({ children }: { children: ReactNode }) {
  const [all, setCustomers] = useState<CrrCustomer[]>(customersSeed);
  const { user } = useAuth();
  const [extra, setExtra] = useState<Record<string, number>>({});
  const [stopped, setStopped] = useState<Record<string, boolean>>({});
  const patch = useCallback<Ctx["patch"]>((id, p, text) =>
    setCustomers((x) => x.map((c) => (c.id === id ? { ...c, ...p, history: text ? [{ at: "2026-12-09", text }, ...c.history] : c.history } : c))), []);
  const sendNext = useCallback((id: string) => setExtra((e) => ({ ...e, [id]: (e[id] ?? 0) + 1 })), []);
  const stop = useCallback((id: string) => setStopped((s) => ({ ...s, [id]: true })), []);
  const resume = useCallback((id: string) => setStopped((s) => ({ ...s, [id]: false })), []);
  // generated against the full book (stable numbers), then narrowed to the signed-in salesperson's accounts
  const allPred = useMemo(() => all.map((c, i) => buildPrediction(c, i)), [all]);
  const allOut = useMemo(() => all.map((c, i) => buildOutreach(c, allPred[i], i, extra[c.id] ?? 0, !!stopped[c.id])), [all, allPred, extra, stopped]);
  const owner = user?.role === "sales" ? user.owner : undefined;
  const keep = useMemo(() => new Set(all.filter((c) => !owner || c.salesperson === owner).map((c) => c.id)), [all, owner]);
  const customers = useMemo(() => all.filter((c) => keep.has(c.id)), [all, keep]);
  const predictions = useMemo(() => allPred.filter((p) => keep.has(p.id)), [allPred, keep]);
  const outreach = useMemo(() => allOut.filter((o) => keep.has(o.id)), [allOut, keep]);
  const v = useMemo(() => ({ customers, predictions, outreach, patch, sendNext, stop, resume }), [customers, predictions, outreach, patch, sendNext, stop, resume]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
export function useCrr() {
  const c = useContext(C);
  if (!c) throw new Error("useCrr outside CrrProvider");
  return c;
}
