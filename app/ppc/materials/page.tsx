"use client";
import { Select } from "@/components/fields";
import { useMemo, useState } from "react";
import { Badge, Bar, Chevrons, Explainer, Field, Kpi, Modal, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { COLORS, Series } from "@/components/charts2";
import { Pager, usePaged } from "@/components/Pager";
import { delta } from "@/lib/agg";
import { inRange } from "@/lib/history";
import { lakh, matName, poStats, stockWindow } from "@/lib/metrics";
import { usePeriod } from "@/lib/period";
import { materialRows } from "@/lib/calc";
import { materials, purchaseOrders, vendorShortlist } from "@/lib/data";
import { fmtDate, fmtInt } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { CoverageAlert, ProcurementAction } from "@/lib/types";

const inputs = ["Planned production", "Historical consumption", "Configured consumption ratios", "Current stock", "Reserved & committed quantities", "Open purchase orders", "Expected delivery dates", "Supplier lead times", "Approved safety stock levels"];
const stageIdx: Record<string, number> = { "Requirement calculated": 0, "Alert generated": 1, "Recommendation prepared": 2, Approved: 3, Rejected: 3 };

export default function Materials() {
  const { actions, decideAction, can } = useStore();
  const rows = materialRows();
  const p = usePeriod();
  const [sel, setSel] = useState("ore");
  const [supF, setSupF] = useState("All");
  const ps = poStats(p.from, p.to), pp = poStats(p.prevFrom, p.prevTo);
  const win = useMemo(() => stockWindow(sel, p.from, p.to), [sel, p.from, p.to]);
  const chart = useMemo(() => { const step = Math.max(1, Math.ceil(win.length / 60)); return win.filter((_, i) => i % step === 0 || i === win.length - 1).map((d) => ({ label: new Date(d.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }), stock: d.stock, receipts: win.filter((x) => x.date <= d.date && x.date > (win[Math.max(0, win.indexOf(d) - step)]?.date ?? "")).reduce((a, x) => a + x.receipts, 0), consumption: win.filter((x) => x.date <= d.date && x.date > (win[Math.max(0, win.indexOf(d) - step)]?.date ?? "")).reduce((a, x) => a + x.consumption, 0) })); }, [win]);
  const selRow = rows.find((r) => r.id === sel)!;
  const poRows = useMemo(() => ps.rows.filter((r) => supF === "All" || r.materialId === supF), [ps.rows, supF]);
  const poPg = usePaged(poRows, 8);
  const suppliers = useMemo(() => { const m = new Map<string, { n: number; late: number; v: number }>(); ps.rows.forEach((r) => { const e = m.get(r.supplier) ?? { n: 0, late: 0, v: 0 }; e.n++; e.v += r.value; if (r.status === "Received late") e.late++; m.set(r.supplier, e); }); return [...m.entries()].map(([name, e]) => ({ name, ...e })).sort((a, b) => b.v - a.v).slice(0, 8); }, [ps.rows]);
  const [filter, setFilter] = useState<"All" | CoverageAlert>("All");
  const [open, setOpen] = useState<ProcurementAction | null>(null);
  const [vendor, setVendor] = useState("");
  const [note, setNote] = useState("");
  const shown = rows.filter((r) => filter === "All" || r.alert === filter);
  const canApprove = can("approve-procurement");

  const notices = [
    { t: "Material approaching reorder threshold", items: rows.filter((r) => r.alert === "Monitor").map((r) => r.name) },
    { t: "Stock insufficient for upcoming production", items: rows.filter((r) => r.alert === "Reorder" || r.alert === "Critical").map((r) => r.name) },
    { t: "Open PO delayed against requirement date", items: rows.filter((r) => r.poDelayed).map((r) => `${r.nextPo!.id} (${r.name})`) },
    { t: "Expected requirement not covered by committed receipts", items: rows.filter((r) => r.available + (r.poDelayed ? 0 : r.openPoQty) < r.dailyReq * (r.leadDays + 7)).map((r) => r.name) },
    { t: "Procurement action awaiting approval", items: actions.filter((a) => a.stage === "Recommendation prepared").map((a) => `${a.id} (${materials.find((m) => m.id === a.materialId)!.name})`) },
  ];
  const act = open ? { m: rows.find((r) => r.id === open.materialId)!, a: open } : null;

  const decide = (d: "Approved" | "Rejected") => {
    if (!open) return;
    decideAction(open.id, d, d === "Approved" ? vendor || vendorShortlist[open.materialId][0] : undefined, note || undefined);
    setOpen(null); setNote(""); setVendor("");
  };

  return (
    <div className="rise">
      <PageHeader eyebrow="PPC · Raw-material requirement & procurement intelligence" title="Know what to buy, how much, and when"
        lede="Requirements are calculated from planned output and live stock. The system prepares the recommendation; authorised purchase personnel approve the purchase and the vendor." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Materials to order" value={rows.filter((r) => r.alert === "Reorder" || r.alert === "Critical").length} unit={`of ${rows.length}`} tone="bad" sub="Below lead-time cover or safety stock" />
        <Kpi label="Approvals waiting" value={actions.filter((a) => a.stage === "Recommendation prepared").length} tone="warn" sub="Recommendations prepared" />
        <Kpi label="Purchase spend" value={lakh(ps.spend)} delta={delta(ps.spend, pp.spend)} sub={`${ps.count} POs in period`} />
        <Kpi label="On-time delivery" value={ps.onTime.toFixed(0)} unit="%" delta={delta(ps.onTime, pp.onTime)} tone={ps.onTime >= 90 ? "ok" : "warn"} sub={`${ps.late} late receipts`} />
      </div>

      <Panel className="mt-4" title="Raw-material coverage" flush
        sub="Alert rule: Critical if below safety stock · Reorder if cover < lead time · Monitor if cover < 1.5× lead time"
        actions={<Select className="field" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Filter by alert">{["All", "Critical", "Reorder", "Monitor", "Normal"].map((f) => <option key={f}>{f}</option>)}</Select>}>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Material</th><th className="r">Available stock</th><th className="r">Safety</th><th className="r">Planned req. (to 31 Dec)</th><th>Coverage</th><th>Next receipt</th><th className="r">Recommended order</th><th>Alert</th></tr></thead>
            <tbody>
              {shown.map((m) => (
                <tr key={m.id} className={`cursor-pointer hover:bg-[#f6f8fa] ${sel === m.id ? "bg-[var(--brand-wash)]" : ""}`} onClick={() => setSel(m.id)}>
                  <td className="font-medium">{m.name}<div className="text-[11.5px] font-normal text-[var(--ink-3)]">Lead time {m.leadDays} d · {m.source}</div></td>
                  <td className="r num">{fmtInt(m.available)} <span className="text-[11px] text-[var(--ink-3)]">{m.unit}</span></td>
                  <td className="r num text-[var(--ink-3)]">{fmtInt(m.safety)}</td>
                  <td className="r num">{fmtInt(m.plannedRequirement)}</td>
                  <td className="min-w-[170px]">
                    <div className="flex items-center gap-2"><div className="flex-1"><Bar value={m.coverageDays} max={m.leadDays * 2.5} mark={m.leadDays} height={6} tone={m.alert === "Normal" ? "ok" : m.alert === "Monitor" ? "amber" : "bad"} /></div><span className="num w-[52px] text-right text-[12px]">{m.coverageDays.toFixed(1)} d</span></div>
                    <div className="text-[11px] text-[var(--ink-3)]">cover ends {fmtDate(m.coverageEnd)}</div>
                  </td>
                  <td className="text-[12.5px]">{m.nextPo ? <>{fmtDate(m.nextPo.expected)} · <span className="num">{fmtInt(m.nextPo.qty)}</span>{m.poDelayed && <span className="ml-1 font-semibold text-[var(--bad)]">late</span>}</> : <span className="text-[var(--ink-3)]">No open PO</span>}</td>
                  <td className="r num">{m.recommendedQty > 0 && m.alert !== "Normal" ? fmtInt(m.recommendedQty) : "—"}</td>
                  <td><StatusBadge s={m.alert} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel className="mt-4" title={`Stock movement · ${selRow.name}`} sub={`Closing stock, receipts and consumption (${selRow.unit}). Select a material in the table above or here.`}
        actions={<Select className="field" value={sel} onChange={(e) => setSel(e.target.value)} aria-label="Material">{rows.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>}>
        <Series label={`Stock movement for ${selRow.name}`} height={260} data={chart} refLine={{ y: selRow.safety, label: `Safety ${fmtInt(selRow.safety)}` }}
          series={[{ key: "receipts", name: "Receipts", color: COLORS.ok }, { key: "consumption", name: "Consumption", color: COLORS.amber }, { key: "stock", name: "Closing stock", kind: "line", color: COLORS.brand }]} />
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1.35fr]">
        <Panel title="Automated notifications" sub="Triggered live from the coverage model" flush>
          <ul className="divide-y divide-[var(--line-soft)]">
            {notices.map((n) => (
              <li key={n.t} className="flex items-start justify-between gap-3 px-4 py-3">
                <div><div className="text-[13px] font-medium">{n.t}</div><div className="text-[12px] text-[var(--ink-3)]">{n.items.length ? n.items.join(" · ") : "Nothing triggered"}</div></div>
                <Badge tone={n.items.length ? "warn" : "ok"}>{n.items.length}</Badge>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="From requirement to action" sub="Each recommendation moves through four stages; final approval sits with authorised purchase personnel." flush>
          <div className="space-y-4 p-4">
            {actions.map((a) => {
              const m = rows.find((r) => r.id === a.materialId)!;
              const idx = stageIdx[a.stage];
              return (
                <div key={a.id} className="rounded-[4px] border border-[var(--line)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-soft)] px-3 py-2">
                    <div className="text-[13px]"><span className="num font-semibold">{a.id}</span> · {m.name} · order <span className="num font-semibold">{fmtInt(m.recommendedQty)}</span> {m.unit} · required by <span className="num">{fmtDate(m.requiredBy)}</span></div>
                    {a.stage === "Approved" ? <Badge tone="ok">Approved · {a.vendor}</Badge> : a.stage === "Rejected" ? <Badge tone="bad">Rejected</Badge> : <Badge tone="warn">{a.stage}</Badge>}
                  </div>
                  <div className="px-3 py-3">
                    <Chevrons steps={["Requirement calculated", "Alert generated", "Recommendation prepared", "Approval"]} active={a.stage === "Approved" || a.stage === "Rejected" ? 3 : idx} />
                    {a.decidedBy && <p className="mt-2 text-[12px] text-[var(--ink-3)]">{a.stage} by {a.decidedBy} on {fmtDate(a.decidedOn!)}{a.note ? ` — “${a.note}”` : ""}</p>}
                    {a.stage === "Recommendation prepared" && (
                      <div className="mt-3 flex items-center gap-3">
                        <button className="btn btn-primary btn-sm" disabled={!canApprove} onClick={() => { setOpen(a); setVendor(vendorShortlist[a.materialId][0]); }}>Review &amp; decide</button>
                        {!canApprove && <span className="text-[12px] text-[var(--ink-3)]">Approval is limited to authorised purchase personnel.</span>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      <Panel className="mt-4" title="Open purchase orders" flush>
        <table className="tbl">
          <thead><tr><th>PO</th><th>Material</th><th>Supplier</th><th className="r">Qty</th><th>Ordered</th><th>Expected</th><th>Status</th></tr></thead>
          <tbody>
            {purchaseOrders.map((p) => {
              const m = rows.find((r) => r.id === p.materialId)!;
              return <tr key={p.id}><td className="num font-medium">{p.id}</td><td>{m.name}</td><td>{p.supplier}</td><td className="r num">{fmtInt(p.qty)}</td><td className="num">{fmtDate(p.orderedOn)}</td><td className="num">{fmtDate(p.expected)}</td><td><StatusBadge s={m.poDelayed && m.nextPo?.id === p.id ? "Delayed" : p.status} /></td></tr>;
            })}
          </tbody>
        </table>
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Purchase orders in period" sub={`${poRows.length} POs · ${lakh(poRows.reduce((a, r) => a + r.value, 0))}`} flush
          actions={<Select className="field" value={supF} onChange={(e) => { setSupF(e.target.value); poPg.setPage(1); }} aria-label="Material filter"><option value="All">All materials</option>{rows.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>}>
          <table className="tbl"><thead><tr><th>PO</th><th>Material</th><th>Supplier</th><th className="r">Qty</th><th className="r">Value</th><th>Ordered</th><th>Received</th></tr></thead>
            <tbody>{poPg.slice.map((r) => <tr key={r.id}><td className="num font-medium">{r.id}</td><td>{matName(r.materialId)}</td><td className="text-[12.5px]">{r.supplier}</td><td className="r num">{fmtInt(r.qty)}</td><td className="r num">{lakh(r.value)}</td><td className="num whitespace-nowrap text-[12.5px]">{fmtDate(r.orderedOn)}</td><td className="num whitespace-nowrap text-[12.5px]">{r.received && inRange(r.received, "2026-04-01", "2026-12-08") ? fmtDate(r.received) : "Open"}{r.status === "Received late" && <span className="ml-1 font-semibold text-[var(--bad)]">late</span>}</td></tr>)}
              {poRows.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-[var(--ink-3)]">No POs in this period.</td></tr>}</tbody></table>
          <Pager p={poPg} />
        </Panel>
        <Panel title="Supplier performance" sub="By value in the period" flush>
          <table className="tbl"><thead><tr><th>Supplier</th><th className="r">POs</th><th className="r">Late</th><th className="r">Value</th></tr></thead>
            <tbody>{suppliers.map((x) => <tr key={x.name}><td className="font-medium text-[12.5px]">{x.name}</td><td className="r num">{x.n}</td><td className={`r num ${x.late ? "font-semibold text-[var(--bad)]" : ""}`}>{x.late}</td><td className="r num">{lakh(x.v)}</td></tr>)}</tbody></table>
        </Panel>
      </div>

      <div className="mt-4">
        <Explainer title="How requirements and alerts are calculated">
          <p className="mb-2 text-[13px] text-[var(--ink-2)]">Requirement = planned production × configured consumption ratios, netted against current stock, reserved quantities and open purchase orders, using each supplier&apos;s lead time and the approved safety stock.</p>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">{inputs.map((t) => <div key={t} className="rounded-[4px] border border-[#cfd9e6] bg-[var(--brand-wash)] px-3 py-2 text-[12.5px] font-medium text-[var(--brand-ink)]">{t}</div>)}</div>
          <p className="mt-2 text-[12.5px] text-[var(--ink-2)]">Alert rule: Critical if below safety stock · Reorder if cover is shorter than lead time · Monitor if cover is under 1.5× lead time. The system prepares the recommendation; authorised purchase personnel approve the order and the vendor.</p>
        </Explainer>
      </div>

      <Modal open={!!act} onClose={() => setOpen(null)} title={act ? `Decide ${act.a.id} — ${act.m.name}` : ""}>
        {act && (
          <div className="space-y-4">
            <dl className="grid grid-cols-3 gap-3 text-[13px]">
              <div><dt className="text-[11.5px] text-[var(--ink-3)]">Recommended qty</dt><dd className="num text-[16px] font-semibold">{fmtInt(act.m.recommendedQty)} {act.m.unit}</dd></div>
              <div><dt className="text-[11.5px] text-[var(--ink-3)]">Cover left</dt><dd className="num text-[16px] font-semibold">{act.m.coverageDays.toFixed(1)} d</dd></div>
              <div><dt className="text-[11.5px] text-[var(--ink-3)]">Lead time</dt><dd className="num text-[16px] font-semibold">{act.m.leadDays} d</dd></div>
            </dl>
            <Field label="Vendor selection"><Select className="field w-full" value={vendor} onChange={(e) => setVendor(e.target.value)}>{vendorShortlist[act.a.materialId].map((v) => <option key={v}>{v}</option>)}</Select></Field>
            <Field label="Note (optional)"><textarea className="field w-full" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. split across two vendors" /></Field>
            <div className="flex justify-end gap-2"><button className="btn btn-danger" onClick={() => decide("Rejected")}>Reject</button><button className="btn btn-primary" onClick={() => decide("Approved")}>Approve purchase</button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
