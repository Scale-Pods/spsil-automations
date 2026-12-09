"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { HBars, COLORS, Series } from "@/components/charts2";
import { Pager, usePaged } from "@/components/Pager";
import { Select } from "@/components/fields";
import { Kpi, PageHeader, Panel, Tabs } from "@/components/ui";
import { bucketize, delta } from "@/lib/agg";
import { fmtDateLong, fmtInt } from "@/lib/format";
import { customers, inRange, leadStages, leadsSeed, monthLabel, orders, salespeople } from "@/lib/history";
import { crore, lakh, salesStats } from "@/lib/metrics";
import { usePeriod } from "@/lib/period";
import { useAuth } from "@/lib/auth";

const pcol: Record<string, string> = { TMT: COLORS.brand, Billets: COLORS.sky, "Sponge iron": COLORS.amber, "Binding wire": COLORS.grey };

export default function Analytics() {
  const p = usePeriod();
  const { user } = useAuth();
  const owner = user?.role === "sales" ? user.owner : undefined;
  const [metric, setMetric] = useState<"mt" | "value">("mt");
  const [prodF, setProdF] = useState("All");
  const s = salesStats(p.from, p.to, owner), sp = salesStats(p.prevFrom, p.prevTo, owner);
  const rows = useMemo(() => s.rows.filter((o) => prodF === "All" || o.product === prodF), [s.rows, prodF]);
  const { buckets, gran } = useMemo(() => bucketize(rows, (o) => o.date, p.from, p.to, () => ({ mt: 0, value: 0 }), (b, o) => { b.mt += o.qty; b.value += o.value / 1e5; }), [rows, p.from, p.to]);
  const cust = useMemo(() => new Map(customers.map((c) => [c.id, c])), []);
  const group = (f: (o: (typeof rows)[number]) => string) => { const m = new Map<string, number>(); rows.forEach((o) => m.set(f(o), (m.get(f(o)) ?? 0) + (metric === "mt" ? o.qty : o.value / 1e5))); return [...m.entries()].map(([name, value]) => ({ name, value: +value.toFixed(1) })).sort((a, b) => b.value - a.value); };
  const byProduct = group((o) => o.product).map((d) => ({ ...d, color: pcol[d.name] }));
  const byCity = group((o) => cust.get(o.customerId)!.city).slice(0, 8);
  const bySeg = group((o) => cust.get(o.customerId)!.segment);
  const fmt = metric === "mt" ? (n: number) => `${fmtInt(n)}` : (n: number) => `₹${n.toFixed(0)}L`;
  const byRep = (owner ? [owner] : salespeople).map((r) => { const x = salesStats(p.from, p.to, r); return { r, ...x }; });
  const top = useMemo(() => { const m = new Map<string, { mt: number; v: number }>(); rows.forEach((o) => { const e = m.get(o.customerId) ?? { mt: 0, v: 0 }; e.mt += o.qty; e.v += o.value; m.set(o.customerId, e); }); return [...m.entries()].sort((a, b) => b[1].v - a[1].v).slice(0, 8); }, [rows]);
  const ordersSorted = useMemo(() => [...rows].reverse(), [rows]);
  const pg = usePaged(ordersSorted, 10);
  const price = useMemo(() => { const ms = [...new Set(orders.filter((o) => (!owner || o.salesperson === owner) && inRange(o.date, "2026-04-01", p.to)).map((o) => o.date.slice(0, 7)))].sort(); return ms.map((k) => { const row: Record<string, string | number> = { label: monthLabel(k) }; (["TMT", "Billets"] as const).forEach((pr) => { const os = orders.filter((o) => o.date.startsWith(k) && o.product === pr && (!owner || o.salesperson === owner)); row[pr] = os.length ? Math.round(os.reduce((a, o) => a + o.value, 0) / os.reduce((a, o) => a + o.qty, 0)) : 0; }); return row; }); }, [owner, p.to]);
  const leadsIn = leadsSeed.filter((l) => (!owner || l.owner === owner) && inRange(l.created, p.from, p.to));
  const funnel = leadStages.filter((x) => x !== "Lost").map((st, i) => ({ name: st, value: leadsIn.filter((l) => { const k = leadStages.indexOf(l.stage); return l.stage !== "Lost" && k >= i; }).length, color: i === 5 ? COLORS.ok : COLORS.brand }));

  return (
    <div className="rise">
      <PageHeader eyebrow="Sales" title="Sales analytics" lede={owner ? `Orders booked on your accounts, ${p.label}.` : `Orders booked across all accounts, ${p.label}.`} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi label="Volume booked" value={fmtInt(s.mt)} unit="MT" delta={delta(s.mt, sp.mt)} sub={`Target ${fmtInt(s.target)} MT · ${s.ach.toFixed(0)}%`} tone={s.ach >= 95 ? "ok" : "warn"} />
        <Kpi label="Order value" value={crore(s.value)} delta={delta(s.value, sp.value)} sub={`${s.orders} orders · ${s.customers} customers`} />
        <Kpi label="Average realisation" value={`₹${fmtInt(s.avgRate)}`} unit="/ MT" delta={delta(s.avgRate, sp.avgRate)} sub="Weighted across products" />
      </div>
      <Panel className="mt-4" title={`Orders booked per ${gran}`} actions={<>
        <Select className="field" value={prodF} onChange={(e) => setProdF(e.target.value)} aria-label="Product filter"><option value="All">All products</option>{Object.keys(pcol).map((k) => <option key={k}>{k}</option>)}</Select>
        <Tabs tabs={[{ id: "mt", label: "Volume (MT)" }, { id: "value", label: "Value (₹ L)" }]} value={metric} onChange={setMetric} />
      </>}>
        <Series label="Orders booked over time" height={260} data={buckets.map((b) => ({ ...b, value: +b.value.toFixed(1) }))} series={[{ key: metric, name: metric === "mt" ? "MT" : "₹ lakh", color: COLORS.brand, kind: "area" }]} />
      </Panel>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel title="By product"><HBars label="By product" data={byProduct} fmt={fmt} width={96} /></Panel>
        <Panel title="By region"><HBars label="By region" data={byCity} fmt={fmt} width={86} /></Panel>
        <Panel title="By customer segment"><HBars label="By segment" data={bySeg} fmt={fmt} width={150} /></Panel>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Average realisation by month" sub="₹ per MT"><Series label="Price trend" height={230} data={price} yDomain={["auto", "auto"]} series={[{ key: "TMT", name: "TMT", kind: "line", color: COLORS.brand }, { key: "Billets", name: "Billets", kind: "line", color: COLORS.amber }]} tipFmt={(v) => `₹${fmtInt(v)}`} /></Panel>
        <Panel title="Lead funnel" sub="Leads created in the period that reached each stage"><HBars label="Lead funnel" data={funnel} width={140} /></Panel>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title={owner ? "My target" : "Salesperson performance"} flush>
          <table className="tbl"><thead><tr><th>Salesperson</th><th className="r">MT</th><th className="r">Target</th><th className="r">Achieved</th><th className="r">Value</th></tr></thead>
            <tbody>{byRep.map((x) => <tr key={x.r}><td className="font-medium">{x.r}</td><td className="r num">{fmtInt(x.mt)}</td><td className="r num">{fmtInt(x.target)}</td><td className={`r num font-semibold ${x.ach >= 95 ? "text-[var(--ok)]" : "text-[var(--warn)]"}`}>{x.ach.toFixed(0)}%</td><td className="r num">{crore(x.value)}</td></tr>)}</tbody></table>
        </Panel>
        <Panel title="Top customers" flush actions={<Link className="btn btn-sm" href="/sales/customers">All</Link>}>
          <table className="tbl"><thead><tr><th>Customer</th><th className="r">MT</th><th className="r">Value</th></tr></thead>
            <tbody>{top.map(([id, x]) => <tr key={id}><td className="font-medium"><Link className="hover:underline" href={`/sales/customers?id=${id}`}>{cust.get(id)!.name}</Link></td><td className="r num">{fmtInt(x.mt)}</td><td className="r num">{lakh(x.v)}</td></tr>)}</tbody></table>
        </Panel>
      </div>
      <Panel className="mt-4" title="Order book" sub={`${ordersSorted.length} orders in the period`} flush>
        <table className="tbl"><thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Product</th><th className="r">MT</th><th className="r">Rate / MT</th><th className="r">Value</th><th>Status</th></tr></thead>
          <tbody>{pg.slice.map((o) => <tr key={o.id}><td className="num font-medium">{o.id}</td><td className="num whitespace-nowrap text-[12.5px]">{fmtDateLong(o.date)}</td><td><Link className="hover:underline" href={`/sales/customers?id=${o.customerId}`}>{cust.get(o.customerId)!.name}</Link></td><td>{o.product}</td><td className="r num">{o.qty}</td><td className="r num">{fmtInt(o.rate)}</td><td className="r num">{lakh(o.value)}</td><td>{o.status}</td></tr>)}</tbody></table>
        <Pager p={pg} />
      </Panel>
    </div>
  );
}
