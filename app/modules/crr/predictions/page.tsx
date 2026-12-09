"use client";
import { Fragment, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Search } from "lucide-react";
import { Select } from "@/components/fields";
import { AlertBadge, alertHelp, ConfBadge, TierBadge, TrendMark } from "@/components/crr/atoms";
import { useCrr } from "@/components/crr/CrrContext";
import { Callout, Panel } from "@/components/ui";
import type { Prediction } from "@/lib/crr-data";
import { fmtDateLong } from "@/lib/format";

type Key = keyof Prediction;
const cols: { k: Key; label: string; help: string; cls?: string }[] = [
  { k: "party", label: "Customer", help: "Customer in the system" },
  { k: "alert", label: "Alert", help: "Outreach class: reactivation, reminder (≤ 14 days), restock, liquidation or monitor" },
  { k: "tier", label: "Tier", help: "By cumulative ordered quantity: A > 3,000 MT, B 1,000–3,000, C 200–999, D < 200" },
  { k: "trend", label: "Trend", help: "Order-volume trend over recent orders" },
  { k: "lastOrderMonth", label: "Last order", help: "Month of the most recent non-zero order" },
  { k: "predictedDate", label: "Predicted date", help: "Last order + average gap, adjusted for trend. Overdue customers: today + half the gap" },
  { k: "predictedQty", label: "Qty (MT)", help: "Trend-adjusted average order size", cls: "r" },
  { k: "confidence", label: "Confidence", help: "From order recency, data volume and volatility" },
];
const PAGE = 10;

export default function Predictions() {
  const { predictions } = useCrr();
  const [q, setQ] = useState(""); const [alert, setAlert] = useState("All"); const [tier, setTier] = useState("All");
  const [key, setKey] = useState<Key>("predictedDate"); const [asc, setAsc] = useState(true);
  const [open, setOpen] = useState<string | null>(null); const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const f = predictions.filter((p) => (alert === "All" || p.alert === alert) && (tier === "All" || p.tier === tier) && (!t || `${p.party} ${p.product} ${p.salesperson}`.toLowerCase().includes(t)));
    return f.sort((a, b) => { const x = a[key], y = b[key]; const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y)); return asc ? c : -c; });
  }, [predictions, q, alert, tier, key, asc]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE)); const cur = Math.min(page, pages);
  const sort = (k: Key) => { if (k === key) setAsc(!asc); else { setKey(k); setAsc(true); } setPage(1); };
  const f = (fn: () => void) => { fn(); setPage(1); };

  return (
    <div className="space-y-4">
      <Panel title="Reorder predictions" sub={`${rows.length} of ${predictions.length} customers`} flush
        actions={<>
          <div className="relative"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-3)]" /><input className="field w-[220px] pl-8" placeholder="Search customer, product…" value={q} onChange={(e) => f(() => setQ(e.target.value))} aria-label="Search predictions" /></div>
          <Select className="field" value={alert} onChange={(e) => f(() => setAlert(e.target.value))} aria-label="Alert type"><option value="All">Any alert</option>{Object.keys(alertHelp).map((a) => <option key={a} value={a}>{a[0].toUpperCase() + a.slice(1)}</option>)}</Select>
          <Select className="field" value={tier} onChange={(e) => f(() => setTier(e.target.value))} aria-label="Tier"><option value="All">Any tier</option><option>A</option><option>B</option><option>C</option><option>D</option></Select>
        </>}>
        <table className="tbl">
          <thead><tr>
            {cols.map((c) => (
              <th key={c.k} className={c.cls} title={c.help} aria-sort={key === c.k ? (asc ? "ascending" : "descending") : "none"}>
                <button className="inline-flex items-center gap-1 uppercase" onClick={() => sort(c.k)}>{c.label}{key === c.k && (asc ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}</button>
              </th>
            ))}<th className="w-8" />
          </tr></thead>
          <tbody>
            {rows.slice((cur - 1) * PAGE, cur * PAGE).map((p) => (
              <Fragment key={p.id}>
                <tr className="cursor-pointer hover:bg-[#f6f8fa]" onClick={() => setOpen(open === p.id ? null : p.id)}>
                  <td className="font-medium">{p.party}<div className="text-[11.5px] font-normal text-[var(--ink-3)]">{p.product}</div></td>
                  <td><AlertBadge a={p.alert} /></td><td><TierBadge t={p.tier} /></td><td><TrendMark t={p.trend} /></td>
                  <td className="num text-[12.5px]">{p.lastOrderMonth}</td><td className="num">{fmtDateLong(p.predictedDate)}</td><td className="r num font-semibold">{p.predictedQty}</td>
                  <td><ConfBadge c={p.confidence} /></td><td>{open === p.id ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</td>
                </tr>
                {open === p.id && (
                  <tr><td colSpan={9} className="bg-[#f6f8fa] !p-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div><h4 className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Reasoning</h4><p className="rounded-[4px] border border-[var(--line)] bg-white p-3 text-[13px] leading-relaxed">{p.reasoning}</p></div>
                      <div><h4 className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Recommended action</h4><p className="rounded-[4px] border border-[var(--line)] bg-white p-3 text-[13px] leading-relaxed">{p.action}</p>
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Cadence", `${p.cadenceDays} days`], ["Avg monthly", `${p.avgMonthly} MT`], ["Last order", `${p.lastOrderQty} MT`], ["Salesperson", p.salesperson]].map(([a, b]) => <div key={a} className="rounded-[4px] border border-[var(--line)] bg-white p-2"><div className="text-[10.5px] font-semibold uppercase text-[var(--ink-3)]">{a}</div><div className="num text-[13px] font-semibold">{b}</div></div>)}</div></div>
                    </div>
                  </td></tr>
                )}
              </Fragment>
            ))}
            {rows.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-[var(--ink-3)]">No predictions match these filters.</td></tr>}
          </tbody>
        </table>
        {pages > 1 && <div className="flex items-center justify-between border-t border-[var(--line-soft)] px-4 py-2.5 text-[12.5px] text-[var(--ink-2)]"><span>Page {cur} of {pages}</span><div className="flex gap-1.5"><button className="btn btn-sm" disabled={cur === 1} onClick={() => setPage(cur - 1)}>Previous</button><button className="btn btn-sm" disabled={cur === pages} onClick={() => setPage(cur + 1)}>Next</button></div></div>}
      </Panel>
      <Callout>Predictions are decision-support for the sales team. They never set or communicate a steel price.</Callout>
    </div>
  );
}
