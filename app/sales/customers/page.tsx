"use client";
import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Select } from "@/components/fields";
import { COLORS, Series } from "@/components/charts2";
import { Drawer } from "@/components/Drawer";
import { Pager, usePaged } from "@/components/Pager";
import { Badge, Kpi, PageHeader, Panel, type Tone } from "@/components/ui";
import { bucketize } from "@/lib/agg";
import { fmtDateLong, fmtInt } from "@/lib/format";
import { customers as allCust, dayDiff, inRange, leadsSeed, monthLabel, NOW, orders } from "@/lib/history";
import { lakh, crore } from "@/lib/metrics";
import { usePeriod } from "@/lib/period";
import { useAuth } from "@/lib/auth";
import { useCrr } from "@/components/crr/CrrContext";

type Health = "Active" | "Due soon" | "Overdue" | "Dormant";
const hTone: Record<Health, Tone> = { Active: "ok", "Due soon": "amber", Overdue: "bad", Dormant: "neutral" };
const health = (last: string, cycle: number): Health => { const since = dayDiff(last, NOW); return since > cycle * 2.5 ? "Dormant" : since > cycle ? "Overdue" : since > cycle * 0.8 ? "Due soon" : "Active"; };

function Page() {
  const { user } = useAuth();
  const owner = user?.role === "sales" ? user.owner : undefined;
  const p = usePeriod();
  const router = useRouter();
  const openId = useSearchParams().get("id");
  const { predictions } = useCrr();
  const [q, setQ] = useState(""); const [prod, setProd] = useState("All"); const [sp, setSp] = useState("All"); const [hf, setHf] = useState("All");

  const base = useMemo(() => allCust.filter((c) => !owner || c.salesperson === owner), [owner]);
  const rows = useMemo(() => base.map((c) => {
    const os = orders.filter((o) => o.customerId === c.id && inRange(o.date, p.from, p.to));
    const last = orders.filter((o) => o.customerId === c.id).at(-1)?.date ?? c.lastOrder;
    return { c, n: os.length, mt: os.reduce((a, o) => a + o.qty, 0), value: os.reduce((a, o) => a + o.value, 0), last, h: health(last, c.cycleDays) };
  }).filter((r) => (prod === "All" || r.c.product === prod) && (sp === "All" || r.c.salesperson === sp) && (hf === "All" || r.h === hf) && (!q.trim() || `${r.c.name} ${r.c.city}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.value - a.value), [base, p.from, p.to, prod, sp, hf, q]);
  const pg = usePaged(rows, 12);
  const active = rows.filter((r) => r.n > 0).length;
  const cur = base.find((c) => c.id === openId) ?? null;
  const curOrders = useMemo(() => (cur ? orders.filter((o) => o.customerId === cur.id) : []), [cur]);
  const monthly = useMemo(() => cur ? bucketize(curOrders, (o) => o.date, "2026-04-01", "2026-12-08", () => ({ mt: 0 }), (b, o) => { b.mt += o.qty; }).buckets.map((b) => ({ ...b, label: monthLabel(b.key) })) : [], [cur, curOrders]);
  const pred = cur ? predictions.find((x) => x.id === cur.id) : undefined;

  return (
    <div className="rise">
      <PageHeader eyebrow="Sales" title="Customers" lede={owner ? `Your ${base.length} accounts, with buying activity for the selected period.` : "Customer book with buying activity, reorder health and owner."} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Customers" value={rows.length} sub={`${active} ordered in this period`} />
        <Kpi label="Volume ordered" value={fmtInt(rows.reduce((a, r) => a + r.mt, 0))} unit="MT" tone="brand" sub={crore(rows.reduce((a, r) => a + r.value, 0))} />
        <Kpi label="Overdue to reorder" value={rows.filter((r) => r.h === "Overdue").length} tone="bad" href="/modules/crr/predictions" sub="Past their usual buying cycle" />
        <Kpi label="Due soon" value={rows.filter((r) => r.h === "Due soon").length} tone="warn" href="/modules/crr/outreach" sub="Within 20% of cycle" />
      </div>
      <Panel className="mt-4" title="Customer register" sub="Click a customer for order history and reorder outlook" flush
        actions={<>
          <div className="relative"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-3)]" /><input className="field w-[190px] pl-8" placeholder="Search customer, city…" value={q} onChange={(e) => { setQ(e.target.value); pg.setPage(1); }} aria-label="Search customers" /></div>
          <Select className="field" value={prod} onChange={(e) => { setProd(e.target.value); pg.setPage(1); }} aria-label="Product"><option value="All">Any product</option>{["TMT", "Billets", "Sponge iron", "Binding wire"].map((s) => <option key={s}>{s}</option>)}</Select>
          {!owner && <Select className="field" value={sp} onChange={(e) => { setSp(e.target.value); pg.setPage(1); }} aria-label="Salesperson"><option value="All">Any salesperson</option>{["R. Sharma", "A. Sen", "V. Kumar"].map((s) => <option key={s}>{s}</option>)}</Select>}
          <Select className="field" value={hf} onChange={(e) => { setHf(e.target.value); pg.setPage(1); }} aria-label="Reorder health"><option value="All">Any health</option>{(Object.keys(hTone) as Health[]).map((s) => <option key={s}>{s}</option>)}</Select>
        </>}>
        <table className="tbl">
          <thead><tr><th>Customer</th><th>Region</th><th>Product</th><th>Owner</th><th className="r">Orders</th><th className="r">MT</th><th className="r">Value</th><th>Last order</th><th>Health</th></tr></thead>
          <tbody>
            {pg.slice.map(({ c, n, mt, value, last, h }) => (
              <tr key={c.id} className="cursor-pointer hover:bg-[#f6f8fa]" onClick={() => router.replace(`/sales/customers?id=${c.id}`)}>
                <td className="font-medium">{c.name}<div className="text-[11.5px] font-normal text-[var(--ink-3)]">{c.segment}</div></td><td>{c.city}</td><td>{c.product}</td><td>{c.salesperson}</td>
                <td className="r num">{n}</td><td className="r num">{fmtInt(mt)}</td><td className="r num">{lakh(value)}</td><td className="num whitespace-nowrap text-[12.5px]">{fmtDateLong(last)}</td><td><Badge tone={hTone[h]}>{h}</Badge></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-[var(--ink-3)]">No customers match.</td></tr>}
          </tbody>
        </table>
        <Pager p={pg} />
      </Panel>

      <Drawer open={!!cur} onClose={() => router.replace("/sales/customers")} title={cur?.name ?? ""} sub={cur && `${cur.city} · ${cur.segment} · customer since ${cur.since.slice(0, 4)}`} width={680}>
        {cur && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-3">
              {[["Primary product", `${cur.product} · ${cur.grade}`], ["Salesperson", cur.salesperson], ["Contact", `${cur.contact}`], ["Phone", cur.phone], ["Credit terms", `${cur.creditDays} days`], ["Buying cycle", `~${cur.cycleDays} days`]].map(([a, b]) => <div key={a}><div className="text-[11.5px] font-medium text-[var(--ink-3)]">{a}</div><div className="font-medium">{b}</div></div>)}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Kpi label="FY-to-date volume" value={fmtInt(curOrders.reduce((a, o) => a + o.qty, 0))} unit="MT" />
              <Kpi label="FY-to-date value" value={crore(curOrders.reduce((a, o) => a + o.value, 0))} />
              <Kpi label="Orders" value={curOrders.length} sub={`avg ${fmtInt(curOrders.reduce((a, o) => a + o.qty, 0) / (curOrders.length || 1))} MT`} />
            </div>
            <Panel title="Volume by month"><Series label="Monthly volume" height={190} data={monthly} series={[{ key: "mt", name: "MT", color: COLORS.brand }]} tipFmt={(v) => `${fmtInt(v)} MT`} /></Panel>
            {pred && (
              <div className="rounded-[6px] border border-[#cfd9e6] bg-[var(--brand-wash)] p-3 text-[13px]">
                <div className="mb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--brand)]">Reorder outlook</div>
                Next order expected <strong>{fmtDateLong(pred.predictedDate)}</strong> for about <strong>{pred.predictedQty} MT</strong> ({pred.confidence.toLowerCase()} confidence). {pred.action}
                <div className="mt-2 flex gap-2"><Link className="btn btn-sm" href="/modules/crr/predictions">Predictions</Link><Link className="btn btn-sm" href="/modules/crr/requirements">Requirements & quotes</Link></div>
              </div>
            )}
            <Panel title="Recent orders" flush>
              <table className="tbl"><thead><tr><th>Order</th><th>Date</th><th className="r">MT</th><th className="r">Rate / MT</th><th className="r">Value</th><th>Status</th></tr></thead>
                <tbody>{[...curOrders].reverse().slice(0, 8).map((o) => <tr key={o.id}><td className="num font-medium">{o.id}</td><td className="num whitespace-nowrap text-[12.5px]">{fmtDateLong(o.date)}</td><td className="r num">{o.qty}</td><td className="r num">{fmtInt(o.rate)}</td><td className="r num">{lakh(o.value)}</td><td><Badge tone={o.status === "Delivered" ? "ok" : o.status === "Dispatching" ? "brand" : "amber"}>{o.status}</Badge></td></tr>)}</tbody></table>
            </Panel>
            <p className="text-[12px] text-[var(--ink-3)]">{leadsSeed.filter((l) => l.company === cur.name).length} open leads linked to this account.</p>
          </div>
        )}
      </Drawer>
    </div>
  );
}
export default function CustomersPage() { return <Suspense><Page /></Suspense>; }
