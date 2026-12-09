"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { auditSeed, type AuditRecord, type FieldData } from "@/lib/audit-data";
import type { Side } from "@/lib/audit-engine";
import { toISO, TODAY } from "@/lib/format";
import { useAuth } from "@/lib/auth";

interface Ctx {
  records: AuditRecord[];
  decide: (id: string, decision: "Approved" | "Rejected", by: string, note?: string) => void;
  save: (side: Side, data: FieldData, meta: { ref: string; party: string; material: string }) => AuditRecord;
}
const C = createContext<Ctx | null>(null);

export function AuditProvider({ children }: { children: ReactNode }) {
  const [all, setRecords] = useState<AuditRecord[]>(auditSeed);
  const { user } = useAuth();
  // Purchase staff see purchase-side audits only; finance and management see both sides
  const records = useMemo(() => (user?.role === "purchase" ? all.filter((r) => r.side === "Purchase") : all), [all, user?.role]);
  const decide = useCallback<Ctx["decide"]>((id, decision, by, note) =>
    setRecords((x) => x.map((r) => (r.id === id ? { ...r, decision, decidedBy: by, decidedOn: toISO(TODAY), note } : r))), []);
  const save = useCallback<Ctx["save"]>((side, data, meta) => {
    const rec: AuditRecord = { id: `${side[0]}${Date.now().toString(36).toUpperCase().slice(-5)}`, side, ...meta, date: toISO(TODAY), data, reviewer: side === "Purchase" ? "Purchase team" : "Sales ops" };
    setRecords((x) => [rec, ...x]);
    return rec;
  }, []);
  const v = useMemo(() => ({ records, decide, save }), [records, decide, save]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
export function useAudits() {
  const c = useContext(C);
  if (!c) throw new Error("useAudits outside AuditProvider");
  return c;
}
