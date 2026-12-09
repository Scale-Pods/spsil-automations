"use client";
import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { Select } from "@/components/fields";
import { AuditModal } from "@/components/audit/parts";
import { useAudits } from "@/components/audit/AuditContext";
import { Panel, StatusBadge } from "@/components/ui";
import { runAudit } from "@/lib/audit-engine";
import type { AuditRecord } from "@/lib/audit-data";
import { fmtDateLong } from "@/lib/format";
import { inRange } from "@/lib/history";
import { usePeriod } from "@/lib/period";

const PAGE = 12;
export default function History() {
  const { records } = useAudits();
  const [q, setQ] = useState("");
  const [side, setSide] = useState("All");
  const [status, setStatus] = useState("All");
  const [dec, setDec] = useState("All");
  const [page, setPage] = useState(1);
  const per = usePeriod();
  const [open, setOpen] = useState<AuditRecord | null>(null);

  const rows = useMemo(() => records.map((r) => ({ r, run: runAudit(r.side, r.data) })).filter(({ r, run }) => {
    const t = q.trim().toLowerCase();
    if (!inRange(r.date, per.from, per.to === "2026-12-08" ? "2026-12-09" : per.to)) return false;
    if (t && !`${r.ref} ${r.party} ${r.material}`.toLowerCase().includes(t)) return false;
    if (side !== "All" && r.side !== side) return false;
    if (status !== "All" && run.status !== status) return false;
    if (dec === "Awaiting" ? !!r.decision || run.status === "MATCH" : dec !== "All" && r.decision !== dec) return false;
    return true;
  }), [records, q, side, status, dec, per.from, per.to]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const cur = Math.min(page, pages);
  const shown = rows.slice((cur - 1) * PAGE, cur * PAGE);

  const exportCsv = () => {
    const head = "Reference,Type,Party,Date,Score,Status,Decision\n";
    const body = rows.map(({ r, run }) => [r.ref, r.side, `"${r.party}"`, r.date, run.score, run.status, r.decision ?? ""].join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([head + body], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "audit-history.csv"; a.click(); URL.revokeObjectURL(url);
  };
  const f = (fn: () => void) => { fn(); setPage(1); };

  return (
    <Panel title="Audit history" sub={`${rows.length} of ${records.length} audits in the selected period`} flush
      actions={<>
        <div className="relative"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-3)]" /><input className="field w-[220px] pl-8" placeholder="Search invoice, party…" value={q} onChange={(e) => f(() => setQ(e.target.value))} aria-label="Search audits" /></div>
        <Select className="field" value={side} onChange={(e) => f(() => setSide(e.target.value))} aria-label="Type"><option>All</option><option>Purchase</option><option>Sales</option></Select>
        <Select className="field" value={status} onChange={(e) => f(() => setStatus(e.target.value))} aria-label="Status"><option value="All">Any status</option><option>MATCH</option><option>REVIEW</option><option>CRITICAL</option></Select>
        <Select className="field" value={dec} onChange={(e) => f(() => setDec(e.target.value))} aria-label="Decision"><option value="All">Any decision</option><option>Awaiting</option><option>Approved</option><option>Rejected</option></Select>
        <button className="btn btn-sm" onClick={exportCsv}><Download size={13} /> CSV</button>
      </>}>
      <table className="tbl">
        <thead><tr><th>Reference</th><th>Type</th><th>Party</th><th>Date</th><th className="r">Score</th><th>Status</th><th>Decision</th><th></th></tr></thead>
        <tbody>
          {shown.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-[var(--ink-3)]">No audits match these filters.</td></tr>}
          {shown.map(({ r, run }) => (
            <tr key={r.id}>
              <td className="num whitespace-nowrap font-medium">{r.ref}</td><td>{r.side}</td><td>{r.party}<div className="text-[11.5px] text-[var(--ink-3)]">{r.material}</div></td>
              <td className="num whitespace-nowrap text-[12.5px]">{fmtDateLong(r.date)}</td><td className="r num">{run.score}</td><td><StatusBadge s={run.status} /></td>
              <td>{r.decision ? <StatusBadge s={r.decision} /> : run.status === "MATCH" ? <span className="text-[12px] text-[var(--ink-3)]">Auto-cleared</span> : <span className="text-[12px] text-[var(--warn)]">Awaiting</span>}</td>
              <td className="r"><button className="btn btn-sm" onClick={() => setOpen(r)}>Open</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {pages > 1 && (
        <div className="flex items-center justify-between border-t border-[var(--line-soft)] px-4 py-2.5 text-[12.5px] text-[var(--ink-2)]">
          <span>Page {cur} of {pages}</span>
          <div className="flex gap-1.5"><button className="btn btn-sm" disabled={cur === 1} onClick={() => setPage(cur - 1)}>Previous</button><button className="btn btn-sm" disabled={cur === pages} onClick={() => setPage(cur + 1)}>Next</button></div>
        </div>
      )}
      <AuditModal rec={open} onClose={() => setOpen(null)} />
    </Panel>
  );
}
