"use client";
import clsx from "clsx";
import { CheckCircle2, CircleAlert, CircleDashed, OctagonX } from "lucide-react";
import { useState } from "react";
import { Badge, Bar, Modal, StatusBadge, Tabs, type Tone } from "@/components/ui";
import { docLabel, purchaseDocs, runAudit, salesDocs, verdictLabel, type AuditRun, type DocKey, type FieldResult, type Side, type Verdict } from "@/lib/audit-engine";
import type { AuditRecord } from "@/lib/audit-data";
import { fmtDateLong } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useAudits } from "./AuditContext";

export const verdictTone: Record<Verdict, Tone> = { match: "ok", partial: "amber", mismatch: "bad", critical: "bad", missing: "warn" };
export const VerdictBadge = ({ v }: { v: Verdict }) => <Badge tone={verdictTone[v]}>{v === "critical" ? <strong>Critical</strong> : verdictLabel[v]}</Badge>;

const cellCls: Record<Verdict, string> = {
  match: "bg-[#eaf6ef]", partial: "bg-[#fdf3d6]", mismatch: "bg-[#fbe4e2]", critical: "bg-[#f6cfcb] font-semibold", missing: "bg-[#fbeedd]",
};
const vIcon: Record<Verdict, React.ReactNode> = {
  match: <CheckCircle2 size={15} className="text-[var(--ok)]" />, partial: <CircleAlert size={15} className="text-[#b98500]" />,
  mismatch: <OctagonX size={15} className="text-[var(--bad)]" />, critical: <OctagonX size={15} className="text-[var(--bad)]" />, missing: <CircleDashed size={15} className="text-[var(--warn)]" />,
};
export const scoreTone = (n: number): Tone => (n >= 95 ? "ok" : n >= 75 ? "warn" : "bad");

export const docsFor = (side: Side): DocKey[] => (side === "Purchase" ? purchaseDocs : salesDocs);

/** Full side-by-side matrix. Pass onEdit to make cells editable (workbench). */
export function RawMatrix({ side, run, onEdit }: { side: Side; run: AuditRun; onEdit?: (field: string, doc: DocKey, value: string) => void }) {
  const docs = docsFor(side);
  return (
    <div className="overflow-x-auto">
      <table className="tbl">
        <thead><tr><th>Field</th>{docs.map((d) => <th key={d}>{docLabel[d]}</th>)}<th>Result</th></tr></thead>
        <tbody>
          {run.results.map((r) => (
            <tr key={r.def.key}>
              <td className="font-medium" title={r.def.hint}>{r.def.label}{r.def.critical && <span className="ml-1 text-[10px] font-semibold uppercase text-[var(--bad)]">critical field</span>}</td>
              {docs.map((d) => {
                const applies = r.def.docs.includes(d);
                const cv = r.cellVerdict[d];
                return (
                  <td key={d} className={clsx("min-w-[175px] p-0", applies && cv && cellCls[cv])} title={applies ? r.reason || r.def.hint : "Not applicable"}>
                    {!applies ? <span className="block px-3 py-2 text-[var(--ink-3)]">·</span>
                      : onEdit ? <input className="num w-full bg-transparent px-3 py-2 text-[12.5px] outline-none focus:bg-white focus:ring-2 focus:ring-inset focus:ring-[var(--brand)]" value={r.values[d] ?? ""} placeholder="—" aria-label={`${r.def.label}, ${docLabel[d]}`} onChange={(e) => onEdit(r.def.key, d, e.target.value)} />
                        : <span className="num block px-3 py-2 text-[12.5px]">{r.values[d] || <span className="text-[var(--ink-3)]">—</span>}</span>}
                  </td>
                );
              })}
              <td><VerdictBadge v={r.verdict} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Intelligence({ run }: { run: AuditRun }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[250px_1fr]">
      <div className="rounded-[6px] border border-[var(--line)] p-4">
        <div className="text-[12px] font-medium text-[var(--ink-3)]">Overall score</div>
        <div className="mt-1 flex items-baseline gap-2"><span className="num text-[38px] font-semibold leading-none">{run.score}</span><span className="text-[13px] text-[var(--ink-3)]">/ 100</span></div>
        <div className="mt-3"><Bar value={run.score} tone={scoreTone(run.score)} height={8} /></div>
        <div className="mt-3"><StatusBadge s={run.status} /></div>
        <dl className="mt-4 space-y-1 text-[12.5px]">
          {(["match", "partial", "mismatch", "critical", "missing"] as Verdict[]).map((v) => (
            <div key={v} className="flex justify-between"><dt className="text-[var(--ink-2)]">{verdictLabel[v]}</dt><dd className="num font-semibold">{run.counts[v]}</dd></div>
          ))}
        </dl>
      </div>
      <div className="space-y-4">
        <div>
          <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Issues found ({run.issues.length})</h4>
          {run.issues.length === 0 ? <p className="rounded-[4px] border border-[#bfe0cd] bg-[#eaf6ef] px-3 py-2.5 text-[13px] text-[var(--ok)]">All fields agree across the documents. No action needed.</p> : (
            <ul className="space-y-2">
              {run.issues.map((r) => (
                <li key={r.def.key} className={clsx("flex gap-2.5 rounded-[4px] border px-3 py-2 text-[13px]", r.verdict === "critical" ? "border-[#e6b3ae] bg-[#fbe4e2]" : "border-[var(--line)] bg-white")}>
                  <span className="mt-0.5">{vIcon[r.verdict]}</span>
                  <div><div className="font-medium">{r.def.label} <VerdictBadge v={r.verdict} /></div><div className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">{r.reason}</div></div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Field status</h4>
          <ul className="grid gap-x-6 gap-y-1 text-[12.5px] sm:grid-cols-2">
            {run.results.map((r: FieldResult) => <li key={r.def.key} className="flex items-center gap-2 border-b border-[var(--line-soft)] py-1">{vIcon[r.verdict]}<span className="flex-1">{r.def.label}</span><span className="text-[11.5px] text-[var(--ink-3)]">{verdictLabel[r.verdict]}</span></li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ResultTabs({ side, run, onEdit }: { side: Side; run: AuditRun; onEdit?: (f: string, d: DocKey, v: string) => void }) {
  const [t, setT] = useState<"intel" | "raw">(onEdit ? "raw" : "intel");
  return (
    <div>
      <Tabs tabs={[{ id: "intel", label: "Intelligence view" }, { id: "raw", label: "Raw data view" }]} value={t} onChange={setT} />
      <div className="pt-4">{t === "intel" ? <Intelligence run={run} /> : <RawMatrix side={side} run={run} onEdit={onEdit} />}</div>
      {t === "raw" && <p className="mt-2 text-[11.5px] text-[var(--ink-3)]">Green: agrees across documents · Amber: partial · Red: differs · Orange: missing. Hover a cell to see why.</p>}
    </div>
  );
}

export function DecisionBar({ rec, onDone }: { rec: AuditRecord; onDone?: () => void }) {
  const { can, roleName: person } = useStore();
  const { decide } = useAudits();
  const [note, setNote] = useState("");
  const ok = can("audit-decision");
  if (rec.decision) return <div className="flex flex-wrap items-center gap-2 text-[13px]"><StatusBadge s={rec.decision} /><span className="text-[var(--ink-2)]">by {rec.decidedBy} on {rec.decidedOn && fmtDateLong(rec.decidedOn)}{rec.note ? ` · ${rec.note}` : ""}</span></div>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input className="field min-w-[200px] flex-1" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} disabled={!ok} aria-label="Decision note" />
      <button className="btn btn-danger" disabled={!ok} onClick={() => { decide(rec.id, "Rejected", person, note || undefined); onDone?.(); }}>Reject</button>
      <button className="btn btn-primary" disabled={!ok} onClick={() => { decide(rec.id, "Approved", person, note || undefined); onDone?.(); }}>Approve</button>
      {!ok && <span className="basis-full text-[12px] text-[var(--ink-3)]">Approval is limited to authorised finance / purchase staff.</span>}
    </div>
  );
}

export function AuditModal({ rec, onClose }: { rec: AuditRecord | null; onClose: () => void }) {
  const { records } = useAudits();
  const live = rec ? records.find((r) => r.id === rec.id) ?? rec : null;
  const run = live ? runAudit(live.side, live.data) : null;
  return (
    <Modal wide open={!!live} onClose={onClose} title={live ? `${live.side} audit · ${live.ref}` : ""}>
      {live && run && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]"><StatusBadge s={run.status} /><span><strong>{live.party}</strong></span><span className="text-[var(--ink-2)]">{live.material}</span><span className="num text-[var(--ink-3)]">{fmtDateLong(live.date)}</span><span className="text-[var(--ink-3)]">Reviewer: {live.reviewer}</span></div>
          <ResultTabs side={live.side} run={run} />
          <div className="border-t border-[var(--line-soft)] pt-3"><DecisionBar rec={live} /></div>
        </div>
      )}
    </Modal>
  );
}
