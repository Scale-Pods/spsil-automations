"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { COLORS, Series } from "@/components/charts2";
import { Select } from "@/components/fields";
import { Drawer } from "@/components/Drawer";
import { Pager, usePaged } from "@/components/Pager";
import { Badge, Kpi, Panel, StatusBadge } from "@/components/ui";
import { bucketize, delta } from "@/lib/agg";
import { fmtDateLong, fmtInt } from "@/lib/format";
import { tickets, type Ticket } from "@/lib/history";
import { weighStats } from "@/lib/metrics";
import { usePeriod } from "@/lib/period";
import { useStore } from "@/lib/store";

export function WeighHistory() {
  const p = usePeriod();
  const { tolerance } = useStore();
  const w = weighStats(p.from, p.to, tolerance), wp = weighStats(p.prevFrom, p.prevTo, tolerance);
  const [dir, setDir] = useState("All"); const [st, setSt] = useState("All"); const [q, setQ] = useState(""); const [open, setOpen] = useState<Ticket | null>(null);
  const { buckets, gran } = useMemo(() => bucketize(w.rows, (t) => t.date, p.from, p.to, () => ({ inbound: 0, outbound: 0, alerts: 0 }), (b, t) => { if (t.direction === "Inbound") b.inbound++; else b.outbound++; if (Math.abs(t.variancePct) > tolerance) b.alerts++; }), [w.rows, p.from, p.to, tolerance]);
  const rows = useMemo(() => w.rows.filter((t) => (dir === "All" || t.direction === dir) && (st === "All" || (st === "Beyond tolerance" ? Math.abs(t.variancePct) > tolerance : Math.abs(t.variancePct) <= tolerance)) && (!q.trim() || `${t.id} ${t.vehicle} ${t.party} ${t.material}`.toLowerCase().includes(q.toLowerCase()))), [w.rows, dir, st, q, tolerance]);
  const pg = usePaged(rows, 12);
  const idx = tickets.indexOf(open as Ticket);
  return (
    <>
      <h2 className="mb-2 mt-8 text-[13px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">History · {p.label}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Vehicles weighed" value={fmtInt(w.rows.length)} delta={delta(w.rows.length, wp.rows.length)} sub={`${w.inbound} inbound · ${w.outbound} outbound`} />
        <Kpi label="Material received" value={fmtInt(w.netIn)} unit="MT" delta={delta(w.netIn, wp.netIn)} sub="Net weight, inbound" />
        <Kpi label="Material dispatched" value={fmtInt(w.netOut)} unit="MT" delta={delta(w.netOut, wp.netOut)} sub="Net weight, outbound" />
        <Kpi label="Beyond tolerance" value={w.alerts.length} tone={w.alerts.length ? "warn" : "ok"} delta={delta(w.alerts.length, wp.alerts.length)} goodUp={false} sub={`${((w.alerts.length / (w.rows.length || 1)) * 100).toFixed(1)}% of vehicles · ${w.varMt.toFixed(1)} MT`} />
      </div>
      <Panel className="mt-4" title={`Vehicles per ${gran}`} sub="Weighed vehicles and those beyond tolerance">
        <Series label="Vehicles weighed" height={230} data={buckets} series={[{ key: "inbound", name: "Inbound", stack: "a", color: COLORS.brand }, { key: "outbound", name: "Outbound", stack: "a", color: COLORS.sky }, { key: "alerts", name: "Beyond tolerance", kind: "line", color: COLORS.bad }]} />
      </Panel>
      <Panel className="mt-4" title="Weighment register" sub={`${rows.length} records · click a row for the full ticket`} flush
        actions={<>
          <div className="relative"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-3)]" /><input className="field w-[200px] pl-8" placeholder="Vehicle, party, ticket…" value={q} onChange={(e) => { setQ(e.target.value); pg.setPage(1); }} aria-label="Search weighments" /></div>
          <Select className="field" value={dir} onChange={(e) => { setDir(e.target.value); pg.setPage(1); }} aria-label="Direction"><option value="All">Both directions</option><option>Inbound</option><option>Outbound</option></Select>
          <Select className="field" value={st} onChange={(e) => { setSt(e.target.value); pg.setPage(1); }} aria-label="Tolerance"><option value="All">Any variance</option><option>Beyond tolerance</option><option>Within tolerance</option></Select>
        </>}>
        <table className="tbl">
          <thead><tr><th>Ticket</th><th>Date</th><th>Vehicle</th><th>Material · party</th><th className="r">Expected</th><th className="r">Net</th><th className="r">Variance</th><th>Status</th></tr></thead>
          <tbody>
            {pg.slice.map((t) => (
              <tr key={t.id} className="cursor-pointer hover:bg-[#f6f8fa]" onClick={() => setOpen(t)}>
                <td className="num font-medium">{t.id}<div className="text-[11px] font-normal text-[var(--ink-3)]">{t.direction}</div></td>
                <td className="num whitespace-nowrap text-[12.5px]">{fmtDateLong(t.date)}<div className="text-[11px] text-[var(--ink-3)]">{t.gateTime}</div></td>
                <td className="num whitespace-nowrap text-[12.5px]">{t.vehicle}</td>
                <td>{t.material}<div className="text-[11.5px] text-[var(--ink-3)]">{t.party}</div></td>
                <td className="r num">{t.expectedMt.toFixed(2)}</td><td className="r num">{t.netMt.toFixed(2)}</td>
                <td className={`r num font-semibold ${Math.abs(t.variancePct) > tolerance ? "text-[var(--bad)]" : ""}`}>{t.variancePct > 0 ? "+" : ""}{t.variancePct.toFixed(2)}%</td>
                <td><StatusBadge s={Math.abs(t.variancePct) <= tolerance ? "Matched" : t.state === "Variance alert" ? "Variance alert" : "Cleared"} /></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-[var(--ink-3)]">No weighments match.</td></tr>}
          </tbody>
        </table>
        <Pager p={pg} />
      </Panel>
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open ? `Ticket ${open.id}` : ""} sub={open && `${fmtDateLong(open.date)} · gate ${open.gateTime}`}>
        {open && idx >= 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <Kpi label="Expected" value={open.expectedMt.toFixed(2)} unit="MT" /><Kpi label="Net weighed" value={open.netMt.toFixed(2)} unit="MT" />
              <Kpi label="Variance" value={`${open.variancePct > 0 ? "+" : ""}${open.variancePct.toFixed(2)}%`} tone={Math.abs(open.variancePct) > tolerance ? "bad" : "ok"} />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-[13px]">
              {[["Direction", open.direction], ["Vehicle", open.vehicle], ["Material", open.material], ["Party", open.party], ["Barcode document", open.barcodeDoc], ["SAP reference", open.sapRef], ["Gross weight", `${open.grossMt?.toFixed(2)} MT`], ["Tare weight", `${open.tareMt?.toFixed(2)} MT`], ["Capture channel", open.channel]].map(([a, b]) => <div key={a}><dt className="text-[11.5px] font-medium text-[var(--ink-3)]">{a}</dt><dd className="num font-medium">{b}</dd></div>)}
            </dl>
            {Math.abs(open.variancePct) > tolerance && (
              <div className="rounded-[6px] border border-[var(--line)] p-3 text-[13px]">
                <div className="mb-1 flex items-center gap-2"><Badge tone={open.state === "Cleared" ? "brand" : "bad"}>{open.state === "Cleared" ? "Cleared" : "Open variance alert"}</Badge></div>
                {open.state === "Cleared" ? <>Cleared by {open.clearedBy}. <em className="text-[var(--ink-2)]">“{open.clearNote}”</em></> : "Awaiting clearance from the responsible person before the vehicle exits."}
              </div>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}
