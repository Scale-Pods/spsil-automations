"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { leadsSeed, NOW, type Lead, type LeadStage } from "@/lib/history";

interface Ctx {
  leads: Lead[];
  setStage: (id: string, stage: LeadStage, lostReason?: string) => void;
  note: (id: string, text: string) => void;
  schedule: (id: string, date: string) => void;
  add: (l: Pick<Lead, "company" | "contact" | "phone" | "city" | "source" | "product" | "qty" | "value" | "owner">) => Lead;
}
const C = createContext<Ctx | null>(null);

export function LeadsProvider({ children }: { children: ReactNode }) {
  const [all, setAll] = useState<Lead[]>(leadsSeed);
  const { user } = useAuth();
  const owner = user?.role === "sales" ? user.owner : undefined;
  const leads = useMemo(() => all.filter((l) => !owner || l.owner === owner), [all, owner]);
  const patch = (id: string, f: (l: Lead) => Lead) => setAll((x) => x.map((l) => (l.id === id ? f(l) : l)));
  const setStage = useCallback<Ctx["setStage"]>((id, stage, lostReason) => patch(id, (l) => ({
    ...l, stage, lostReason: stage === "Lost" ? lostReason ?? "Price" : undefined, lastActivity: NOW, nextAction: stage === "Won" || stage === "Lost" ? undefined : l.nextAction,
    activities: [{ at: NOW, text: stage === "Won" ? "Order confirmed" : stage === "Lost" ? `Marked lost (${lostReason ?? "Price"})` : `Moved to ${stage}` }, ...l.activities],
  })), []);
  const note = useCallback<Ctx["note"]>((id, text) => patch(id, (l) => ({ ...l, lastActivity: NOW, activities: [{ at: NOW, text }, ...l.activities] })), []);
  const schedule = useCallback<Ctx["schedule"]>((id, date) => patch(id, (l) => ({ ...l, nextAction: date, activities: [{ at: NOW, text: `Next action scheduled for ${date}` }, ...l.activities] })), []);
  const add = useCallback<Ctx["add"]>((x) => {
    const lead: Lead = { ...x, id: `L-${2700 + all.length}`, stage: "New", created: NOW, lastActivity: NOW, nextAction: NOW, activities: [{ at: NOW, text: "Lead created" }] };
    setAll((a) => [lead, ...a]);
    return lead;
  }, [all.length]);
  const v = useMemo(() => ({ leads, setStage, note, schedule, add }), [leads, setStage, note, schedule, add]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
export function useLeads() {
  const c = useContext(C);
  if (!c) throw new Error("useLeads outside LeadsProvider");
  return c;
}
