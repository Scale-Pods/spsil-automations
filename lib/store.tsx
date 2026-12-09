"use client";
/**
 * App-wide client state.
 * Today it is seeded from lib/data.ts. When Supabase is connected, replace the seeds
 * with fetched rows and make each setter write through (see lib/repo.ts).
 */
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { ProcurementAction, Role, WeighRecord } from "./types";
import { defaultNorms, procurementActionsSeed, weighSeed } from "./data";
import { monthTargets } from "./calc";
import { buildExceptions } from "./calc";
import type { ExceptionItem } from "./calc";
import type { Norms } from "./types";
import { toISO, TODAY } from "./format";

export const roles: { id: Role; label: string; person: string; can: string[] }[] = [
  { id: "management", label: "Management", person: "Management review", can: ["edit-plan", "approve-procurement", "clear-weighbridge", "audit-decision", "quote", "validate-mapping", "edit-kpi"] },
  { id: "ppc", label: "PPC planner", person: "PPC planner", can: ["edit-plan", "clear-weighbridge"] },
  { id: "purchase", label: "Authorised purchase", person: "Purchase head", can: ["approve-procurement", "audit-decision"] },
  { id: "finance", label: "Finance controller", person: "Finance controller", can: ["audit-decision"] },
  { id: "sales", label: "Salesperson", person: "Salesperson", can: ["quote"] },
  { id: "hr", label: "HR", person: "HR business partner", can: ["validate-mapping", "edit-kpi"] },
  { id: "depthead", label: "Department head", person: "Department head", can: ["validate-mapping", "edit-kpi"] },
];

interface Store {
  role: Role;
  setRole: (r: Role) => void;
  can: (perm: string) => boolean;
  roleLabel: string;
  roleName: string;

  targets: Record<string, number>;
  setTarget: (id: string, v: number) => void;
  resetTargets: () => void;
  norms: Norms;
  setNorms: (n: Norms) => void;

  actions: ProcurementAction[];
  decideAction: (id: string, decision: "Approved" | "Rejected", vendor?: string, note?: string) => void;

  weigh: WeighRecord[];
  tolerance: number;
  setTolerance: (n: number) => void;
  advanceWeigh: (id: string) => void;
  clearWeigh: (id: string, note: string) => void;

  ackIds: string[];
  ack: (id: string) => void;
  exceptions: ExceptionItem[];
  allExceptions: ExceptionItem[];
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children, initialRole = "management" }: { children: ReactNode; initialRole?: Role }) {
  const [role, setRole] = useState<Role>(initialRole);
  const [targets, setTargets] = useState<Record<string, number>>({ ...monthTargets });
  const [norms, setNorms] = useState<Norms>(defaultNorms);
  const [actions, setActions] = useState<ProcurementAction[]>(procurementActionsSeed);
  const [weigh, setWeigh] = useState<WeighRecord[]>(weighSeed);
  const [tolerance, setTolerance] = useState(0.5);
  const [ackIds, setAck] = useState<string[]>([]);

  const roleDef = roles.find((r) => r.id === role)!;
  const can = useCallback((p: string) => roleDef.can.includes(p), [roleDef]);

  const decideAction: Store["decideAction"] = useCallback((id, decision, vendor, note) => {
    setActions((a) =>
      a.map((x) =>
        x.id === id
          ? { ...x, stage: decision, vendor, note, decidedBy: roleDef.person, decidedOn: toISO(TODAY) }
          : x,
      ),
    );
  }, [roleDef]);

  const advanceWeigh = useCallback((id: string) => {
    setWeigh((w) =>
      w.map((r) => {
        if (r.id !== id || r.step >= 5) return r;
        const step = (r.step + 1) as WeighRecord["step"];
        // simulate a reading as the vehicle progresses
        if (step === 3) return { ...r, step, tareMt: +(15 + (r.expectedMt % 1.3)).toFixed(2) };
        if (step === 4) return { ...r, step, grossMt: +((r.tareMt ?? 15) + r.expectedMt * 0.6).toFixed(2) };
        if (step === 5) return { ...r, step, grossMt: +((r.tareMt ?? 15) + r.expectedMt * 1.011).toFixed(2) };
        return { ...r, step };
      }),
    );
  }, []);

  const clearWeigh = useCallback((id: string, note: string) => {
    setWeigh((w) => w.map((r) => (r.id === id ? { ...r, step: 7, cleared: true, clearedBy: roleDef.person, clearNote: note } : r)));
  }, [roleDef]);

  const allExceptions = useMemo(
    () => buildExceptions(targets, norms, actions, weigh, tolerance),
    [targets, norms, actions, weigh, tolerance],
  );
  const exceptions = useMemo(() => allExceptions.filter((e) => !ackIds.includes(e.id)), [allExceptions, ackIds]);

  const value: Store = {
    role, setRole, can, roleLabel: roleDef.label, roleName: roleDef.person,
    targets,
    setTarget: (id, v) => setTargets((t) => ({ ...t, [id]: Math.max(0, v) })),
    resetTargets: () => setTargets({ ...monthTargets }),
    norms, setNorms,
    actions, decideAction,
    weigh, tolerance, setTolerance, advanceWeigh, clearWeigh,
    ackIds, ack: (id) => setAck((a) => (a.includes(id) ? a : [...a, id])),
    exceptions, allExceptions,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside StoreProvider");
  return v;
}
