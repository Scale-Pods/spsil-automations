"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Badge, Panel, sevTone } from "@/components/ui";
import { COLORS, Series } from "@/components/charts2";
import { bucketize } from "@/lib/agg";
import { orders, prodDaily } from "@/lib/history";
import type { ExceptionItem } from "@/lib/calc";
import { fmtInt } from "@/lib/format";
import { usePeriod } from "@/lib/period";

export function ProdChart({ unit = "tmt", title, bare }: { unit?: "tmt" | "billet" | "dri"; title?: string; bare?: boolean }) {
  const p = usePeriod();
  const { buckets, gran } = useMemo(() => bucketize(prodDaily, (d) => d.date, p.from, p.to, () => ({ actual: 0, plan: 0 }), (b, d) => { b.actual += d[unit]; b.plan += d[`plan${unit[0].toUpperCase()}${unit.slice(1)}` as "planTmt"]; }), [p.from, p.to, unit]);
  const nm = unit === "tmt" ? "TMT output" : unit === "billet" ? "Billet output" : "Sponge iron output";
  const chart = (
      <Series label={`${nm} against plan`} height={250} data={buckets.map((b) => ({ ...b, actual: Math.round(b.actual), plan: Math.round(b.plan) }))}
        series={[{ key: "actual", name: "Actual", color: COLORS.brand }, { key: "plan", name: "Plan", kind: "line", color: COLORS.amber, dashed: true }]} tipFmt={(v) => `${fmtInt(v)} MT`} />
  );
  if (bare) return <div><div className="mb-1 text-[12px] text-[var(--ink-3)]">{nm} · MT per {gran}</div>{chart}</div>;
  return <Panel title={title ?? `${nm} vs plan`} sub={`MT per ${gran}`} actions={<Link className="btn btn-sm" href="/ppc/planning">Plan detail</Link>}>{chart}</Panel>;
}

export function SalesChart({ owner, title = "Orders booked by product" }: { owner?: string; title?: string }) {
  const p = usePeriod();
  const { buckets, gran } = useMemo(() => bucketize(orders.filter((o) => !owner || o.salesperson === owner), (o) => o.date, p.from, p.to, () => ({ tmt: 0, billet: 0, dri: 0, wire: 0 }), (b, o) => { const k = o.product === "TMT" ? "tmt" : o.product === "Billets" ? "billet" : o.product === "Sponge iron" ? "dri" : "wire"; b[k] += o.qty; }), [p.from, p.to, owner]);
  return (
    <Panel title={title} sub={`MT per ${gran}`} actions={<Link className="btn btn-sm" href="/sales/analytics">Sales analytics</Link>}>
      <Series label="Orders booked by product" height={250} data={buckets}
        series={[{ key: "tmt", name: "TMT", stack: "a", color: COLORS.brand }, { key: "billet", name: "Billets", stack: "a", color: COLORS.sky }, { key: "dri", name: "Sponge iron", stack: "a", color: COLORS.amber }, { key: "wire", name: "Binding wire", stack: "a", color: COLORS.grey }]}
        tipFmt={(v) => `${fmtInt(v)} MT`} />
    </Panel>
  );
}

export function ExceptionPanel({ items, title = "Needs attention", limit = 7 }: { items: ExceptionItem[]; title?: string; limit?: number }) {
  return (
    <Panel title={title} sub={`${items.length} open`} flush>
      <ul className="divide-y divide-[var(--line-soft)]">
        {items.length === 0 && <li className="px-4 py-6 text-center text-[13px] text-[var(--ink-3)]">Nothing needs attention.</li>}
        {items.slice(0, limit).map((e) => (
          <li key={e.id}>
            <Link href={e.href} className="flex items-start gap-3 px-4 py-2.5 hover:bg-[#f6f8fa]">
              <Badge tone={sevTone(e.severity)} dot={false}>{e.severity}</Badge>
              <span className="min-w-0 flex-1"><span className="block text-[13px] font-medium">{e.title}</span><span className="block text-[12px] text-[var(--ink-3)]">{e.detail} · {e.owner}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
