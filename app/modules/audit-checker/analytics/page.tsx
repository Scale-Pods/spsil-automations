"use client";
import { useMemo } from "react";
import { Bar as RBar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis, Line, LineChart } from "recharts";
import { useAudits } from "@/components/audit/AuditContext";
import { Panel, Stat } from "@/components/ui";
import { purchaseFields, runAudit, salesFields } from "@/lib/audit-engine";
import { usePeriod } from "@/lib/period";

const AXIS = { fontSize: 11, fill: "#78828e", fontFamily: "var(--font-plex-mono)" };
const tip = { fontSize: 12, border: "1px solid #dcdfe4", borderRadius: 4, boxShadow: "none" };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function Analytics() {
  const { records: allRecs } = useAudits();
  const per = usePeriod();
  const records = useMemo(() => allRecs.filter((r) => r.date >= per.from && r.date <= (per.to === "2026-12-08" ? "2026-12-09" : per.to)), [allRecs, per.from, per.to]);
  const { monthly, fields, total, rate } = useMemo(() => {
    const runs = records.map((r) => ({ r, run: runAudit(r.side, r.data) }));
    const m = new Map<string, { m: string; MATCH: number; REVIEW: number; CRITICAL: number }>();
    [...runs].sort((a, b) => a.r.date.localeCompare(b.r.date)).forEach(({ r, run }) => {
      const k = r.date.slice(0, 7);
      const e = m.get(k) ?? { m: MON[Number(k.slice(5)) - 1], MATCH: 0, REVIEW: 0, CRITICAL: 0 };
      e[run.status]++; m.set(k, e);
    });
    const monthly = [...m.values()].map((e) => ({ ...e, rate: Math.round(((e.REVIEW + e.CRITICAL) / (e.MATCH + e.REVIEW + e.CRITICAL)) * 100) }));
    const all = [...purchaseFields, ...salesFields];
    const label = new Map(all.map((f) => [`${f.key}`, f.label]));
    const err = new Map<string, number>();
    runs.forEach(({ r, run }) => run.results.forEach((x) => { if (x.verdict !== "match") { const k = `${r.side === "Sales" ? "Sales · " : "Purchase · "}${label.get(x.def.key)}`; err.set(k, (err.get(k) ?? 0) + 1); } }));
    const fields = [...err.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 9);
    const bad = runs.filter((x) => x.run.status !== "MATCH").length;
    return { monthly, fields, total: runs.length, rate: Math.round((bad / (runs.length || 1)) * 100) };
  }, [records]);
  const last = monthly[monthly.length - 1] ?? { m: "–", rate: 0 }, prev = monthly[monthly.length - 2];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Audits analysed" value={total} sub="Purchase and sales" />
        <Stat label="Overall mismatch rate" value={rate} unit="%" tone={rate > 40 ? "bad" : "warn"} sub="Audits needing review or critical" />
        <Stat label={`Mismatch rate · ${last?.m}`} value={last?.rate ?? 0} unit="%" tone="brand" sub={prev ? `${last.rate - prev.rate >= 0 ? "+" : ""}${last.rate - prev.rate} pts vs ${prev.m}` : undefined} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Audit outcomes by month">
          <div className="h-[280px]" role="img" aria-label="Monthly audit outcomes">
            <ResponsiveContainer><BarChart data={monthly} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#e6e9ed" vertical={false} /><XAxis dataKey="m" tick={AXIS} axisLine={false} tickLine={false} /><YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tip} cursor={{ fill: "#f1f5f9" }} /><Legend iconType="square" wrapperStyle={{ fontSize: 12 }} />
              <RBar dataKey="MATCH" stackId="a" fill="#17794a" isAnimationActive={false} /><RBar dataKey="REVIEW" stackId="a" fill="#f5a800" isAnimationActive={false} /><RBar dataKey="CRITICAL" stackId="a" fill="#b3261e" radius={[2, 2, 0, 0]} isAnimationActive={false} />
            </BarChart></ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Mismatch rate trend" sub="Share of audits that were not a clean MATCH">
          <div className="h-[280px]" role="img" aria-label="Mismatch rate trend">
            <ResponsiveContainer><LineChart data={monthly} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#e6e9ed" vertical={false} /><XAxis dataKey="m" tick={AXIS} axisLine={false} tickLine={false} /><YAxis tick={AXIS} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
              <Tooltip contentStyle={tip} formatter={(v) => [`${v}%`, "Mismatch rate"]} /><Line dataKey="rate" stroke="#064a82" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
            </LineChart></ResponsiveContainer>
          </div>
        </Panel>
      </div>
      <Panel title="Fields with the most errors" sub="Number of audits where the field was not a clean match">
        <div className="h-[330px]" role="img" aria-label="Fields with most errors">
          <ResponsiveContainer><BarChart data={fields} layout="vertical" margin={{ top: 0, right: 28, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="#e6e9ed" horizontal={false} /><XAxis type="number" tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={170} tick={{ ...AXIS, fontFamily: "var(--font-plex-sans)", fill: "#4a5663", fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tip} cursor={{ fill: "#f1f5f9" }} formatter={(v) => [v, "Audits"]} />
            <RBar dataKey="n" isAnimationActive={false} barSize={16} radius={[0, 2, 2, 0]} label={{ position: "right", fontSize: 11, fill: "#4a5663" }}>
              {fields.map((f, i) => <Cell key={f.name} fill={i < 3 ? "#064a82" : "#6f93b5"} />)}
            </RBar>
          </BarChart></ResponsiveContainer>
        </div>
      </Panel>
    </div>
  );
}
