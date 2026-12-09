"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, FilePlus2, ShoppingCart, Truck } from "lucide-react";
import { AuditModal, scoreTone } from "@/components/audit/parts";
import { useAudits } from "@/components/audit/AuditContext";
import { Bar, Panel, Stat, StatusBadge } from "@/components/ui";
import { runAudit } from "@/lib/audit-engine";
import type { AuditRecord } from "@/lib/audit-data";
import { fmtDateLong } from "@/lib/format";
import { inRange } from "@/lib/history";
import { usePeriod } from "@/lib/period";

export default function AuditDashboard() {
  const { records } = useAudits();
  const [open, setOpen] = useState<AuditRecord | null>(null);
  const per = usePeriod();
  const all = useMemo(() => records.map((r) => ({ r, run: runAudit(r.side, r.data) })), [records]);
  const rows = useMemo(() => all.filter((x) => inRange(x.r.date, per.from, per.to === "2026-12-08" ? "2026-12-09" : per.to)), [all, per.from, per.to]);
  const n = rows.length;
  const c = (s: string) => rows.filter((x) => x.run.status === s).length;
  const pending = all.filter((x) => !x.r.decision && x.run.status !== "MATCH");
  const avg = Math.round(rows.reduce((s, x) => s + x.run.score, 0) / (n || 1));
  const crit = rows.filter((x) => x.run.counts.critical > 0).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Audits in period" value={n} sub={`${rows.filter((x) => x.r.side === "Purchase").length} purchase · ${rows.filter((x) => x.r.side === "Sales").length} sales`} />
        <Stat label="Passed (MATCH)" value={c("MATCH")} tone="ok" sub={`${Math.round((c("MATCH") / (n || 1)) * 100)}% pass rate`} />
        <Stat label="Need review" value={c("REVIEW")} tone="warn" sub="Minor discrepancies" />
        <Stat label="Critical" value={c("CRITICAL")} tone="bad" sub={`${crit} with GSTIN mismatch`} />
        <Stat label="Average score" value={avg} unit="/ 100" tone={scoreTone(avg)} sub={<Bar value={avg} tone={scoreTone(avg)} height={6} />} />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Link href="/modules/audit-checker/purchase" className="group flex items-center gap-4 rounded-[6px] border border-[var(--line)] bg-white p-4 hover:border-[var(--brand)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-[6px] bg-[var(--brand-tint)] text-[var(--brand)]"><ShoppingCart size={20} /></span>
          <span className="flex-1"><span className="block text-[14px] font-semibold">New purchase audit</span><span className="block text-[12.5px] text-[var(--ink-2)]">Invoice · E-way bill · LR copy · GRN</span></span>
          <ArrowRight size={16} className="text-[var(--ink-3)] group-hover:text-[var(--brand)]" />
        </Link>
        <Link href="/modules/audit-checker/sales" className="group flex items-center gap-4 rounded-[6px] border border-[var(--line)] bg-white p-4 hover:border-[var(--brand)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-[6px] bg-[var(--amber-tint)] text-[var(--amber-ink)]"><Truck size={20} /></span>
          <span className="flex-1"><span className="block text-[14px] font-semibold">New sales audit</span><span className="block text-[12.5px] text-[var(--ink-2)]">Sales invoice · Internal sheet</span></span>
          <ArrowRight size={16} className="text-[var(--ink-3)] group-hover:text-[var(--brand)]" />
        </Link>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Audits in period" flush actions={<Link className="btn btn-sm" href="/modules/audit-checker/history">View all</Link>}>
          <table className="tbl">
            <thead><tr><th>Reference</th><th>Party</th><th>Date</th><th className="r">Score</th><th>Status</th><th>Decision</th></tr></thead>
            <tbody>
              {rows.slice(0, 9).map(({ r, run }) => (
                <tr key={r.id} className="cursor-pointer hover:bg-[#f6f8fa]" onClick={() => setOpen(r)}>
                  <td className="num whitespace-nowrap font-medium">{r.ref}<div className="text-[11px] font-normal text-[var(--ink-3)]">{r.side}</div></td>
                  <td>{r.party}</td><td className="num whitespace-nowrap text-[12.5px]">{fmtDateLong(r.date)}</td>
                  <td className="r num">{run.score}</td><td><StatusBadge s={run.status} /></td>
                  <td>{r.decision ? <StatusBadge s={r.decision} /> : run.status === "MATCH" ? <span className="text-[12px] text-[var(--ink-3)]">Auto-cleared</span> : <span className="text-[12px] text-[var(--warn)]">Awaiting</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Awaiting a decision" sub={`${pending.length} audit${pending.length === 1 ? "" : "s"} with issues (all dates)`} flush>
          <ul className="max-h-[430px] divide-y divide-[var(--line-soft)] overflow-auto">
            {pending.length === 0 && <li className="px-4 py-6 text-center text-[13px] text-[var(--ink-3)]">Nothing waiting.</li>}
            {pending.map(({ r, run }) => (
              <li key={r.id}><button className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-[#f6f8fa]" onClick={() => setOpen(r)}>
                <FilePlus2 size={15} className="mt-0.5 shrink-0 text-[var(--ink-3)]" />
                <span className="min-w-0 flex-1"><span className="num block text-[13px] font-medium">{r.ref}</span><span className="block truncate text-[12px] text-[var(--ink-2)]">{r.party}</span><span className="mt-0.5 block text-[11.5px] text-[var(--ink-3)]">{run.issues[0]?.def.label}{run.issues.length > 1 ? ` +${run.issues.length - 1} more` : ""}</span></span>
                <StatusBadge s={run.status} />
              </button></li>
            ))}
          </ul>
        </Panel>
      </div>
      <AuditModal rec={open} onClose={() => setOpen(null)} />
    </div>
  );
}
