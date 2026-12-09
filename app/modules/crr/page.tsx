"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Bar as RBar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertBadge, TierBadge } from "@/components/crr/atoms";
import { useCrr } from "@/components/crr/CrrContext";
import { Panel, Stat } from "@/components/ui";
import { crrInactive } from "@/lib/data";
import { fmtDateLong, TODAY, toISO } from "@/lib/format";

const AXIS = { fontSize: 11, fill: "#78828e", fontFamily: "var(--font-plex-mono)" };
const tip = { fontSize: 12, border: "1px solid #dcdfe4", borderRadius: 4, boxShadow: "none" };

function Dist({ title, data, label }: { title: string; data: { name: string; value: number; color: string }[]; label: string }) {
  return (
    <Panel title={title}>
      <div className="h-[200px]" role="img" aria-label={label}>
        <ResponsiveContainer><BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#e6e9ed" horizontal={false} /><XAxis type="number" tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={104} tick={{ ...AXIS, fontFamily: "var(--font-plex-sans)", fill: "#4a5663", fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={tip} cursor={{ fill: "#f1f5f9" }} formatter={(v) => [v, "Customers"]} />
          <RBar dataKey="value" barSize={14} radius={[0, 2, 2, 0]} isAnimationActive={false} label={{ position: "right", fontSize: 11, fill: "#4a5663" }}>{data.map((d) => <Cell key={d.name} fill={d.color} />)}</RBar>
        </BarChart></ResponsiveContainer>
      </div>
    </Panel>
  );
}

export default function Overview() {
  const { customers, predictions, outreach } = useCrr();
  const m = useMemo(() => {
    const week = toISO(new Date(TODAY.getTime() + 7 * 86400000));
    const active = outreach.filter((o) => o.status === "In progress" || o.status === "Responded");
    const responded = outreach.filter((o) => o.responded).length;
    const count = (k: (p: (typeof predictions)[number]) => string) => { const m = new Map<string, number>(); predictions.forEach((p) => m.set(k(p), (m.get(k(p)) ?? 0) + 1)); return m; };
    const tiers = count((p) => p.tier), conf = count((p) => p.confidence), tr = count((p) => (p.trend.includes("rising") ? "Rising" : p.trend.includes("falling") ? "Falling" : p.trend === "volatile" ? "Volatile" : "Stable"));
    const mk = (m: Map<string, number>, order: string[], colors: string[]) => order.map((n, i) => ({ name: n, value: m.get(n) ?? 0, color: colors[i] }));
    return {
      total: predictions.length, active: active.length, responded, rate: Math.round((responded / predictions.length) * 100),
      soon: predictions.filter((p) => p.predictedDate <= week).length,
      avgStep: (outreach.reduce((s, o) => s + o.stepsDone, 0) / Math.max(1, active.length || outreach.length)).toFixed(1),
      tiers: mk(tiers, ["A", "B", "C", "D"], ["#064a82", "#3f7ab0", "#f5a800", "#9aa5b1"]).map((d) => ({ ...d, name: `Tier ${d.name}` })),
      conf: mk(conf, ["High", "Medium", "Low"], ["#17794a", "#f5a800", "#b3261e"]),
      trend: mk(tr, ["Rising", "Stable", "Falling", "Volatile"], ["#17794a", "#78828e", "#b3261e", "#b25e00"]),
    };
  }, [predictions, outreach]);
  const today = customers.filter((c) => c.followUpToday).length;
  const pend = customers.filter((c) => c.status === "Pending Quote").length;
  const overdue = customers.filter((c) => c.daysToReorder < 0).length;
  const upcoming = [...predictions].sort((a, b) => a.predictedDate.localeCompare(b.predictedDate)).slice(0, 7);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Customers tracked" value={m.total} sub="With a reorder prediction" />
        <Stat label="Active outreach" value={m.active} tone="brand" sub="Currently being contacted" />
        <Stat label="Responded" value={m.responded} tone="ok" sub={`${m.rate}% response rate`} />
        <Stat label="Orders due soon" value={m.soon} tone="warn" sub="Predicted within 7 days" />
        <Stat label="Avg outreach step" value={m.avgStep} unit="of 5" sub="Progress through the journey" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Follow-ups due today" value={today} sub="Scheduled for the sales team" />
        <Stat label="Pending quotations" value={pend} tone="warn" sub="Ready for pricing entry" />
        <Stat label="Overdue customers" value={overdue} tone={overdue ? "bad" : "ok"} sub="Past their usual reorder date" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Dist title="Tier distribution" data={m.tiers} label="Customers by tier" />
        <Dist title="Prediction confidence" data={m.conf} label="Customers by confidence" />
        <Dist title="Order trend" data={m.trend} label="Customers by trend" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Next expected orders" flush actions={<Link className="btn btn-sm" href="/modules/crr/predictions">All predictions</Link>}>
          <table className="tbl"><thead><tr><th>Customer</th><th>Alert</th><th>Tier</th><th>Predicted date</th><th className="r">Qty (MT)</th></tr></thead>
            <tbody>{upcoming.map((p) => <tr key={p.id}><td className="font-medium">{p.party}<div className="text-[11.5px] font-normal text-[var(--ink-3)]">{p.product}</div></td><td><AlertBadge a={p.alert} /></td><td><TierBadge t={p.tier} /></td><td className="num">{fmtDateLong(p.predictedDate)}</td><td className="r num">{p.predictedQty}</td></tr>)}</tbody></table>
        </Panel>
        <Panel title="Inactive or declining customers" flush>
          <ul className="divide-y divide-[var(--line-soft)]">{crrInactive.map((i) => <li key={i.name} className="px-4 py-2.5"><div className="text-[13px] font-medium">{i.name}</div><div className="text-[12px] text-[var(--ink-2)]">{i.note}</div></li>)}</ul>
        </Panel>
      </div>
    </div>
  );
}
