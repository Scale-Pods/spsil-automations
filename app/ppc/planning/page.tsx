"use client";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Fragment, useState } from "react";
import { Bar, Explainer, Field, Kpi, PageHeader, Panel, StatusBadge, Tabs } from "@/components/ui";
import { Pager, usePaged } from "@/components/Pager";
import { ProdChart } from "@/components/dash/shared";
import { materialRows, progress } from "@/lib/calc";
import { capacities, defaultNorms, products } from "@/lib/data";
import { DAYS_IN_MONTH, fmtDateLong, fmtInt } from "@/lib/format";
import { delta } from "@/lib/agg";
import { downtimeLog, inRange } from "@/lib/history";
import { prodStats } from "@/lib/metrics";
import { usePeriod } from "@/lib/period";
import { useStore } from "@/lib/store";

export default function Planning() {
  const { targets, setTarget, resetTargets, norms, setNorms, can } = useStore();
  const p = usePeriod();
  const editable = can("edit-plan");
  const [unit, setUnit] = useState<"tmt" | "billet" | "dri">("tmt");
  const { c, rows } = progress(targets, norms);
  const mats = materialRows();
  const cur = prodStats(p.from, p.to), prev = prodStats(p.prevFrom, p.prevTo);
  const dt = downtimeLog.filter((d) => inRange(d.date, p.from, p.to));
  const pg = usePaged(dt, 6);
  const stages = [
    { n: "TMT (rolling mill)", plan: cur.pTmt, act: cur.tmt, ach: cur.achTmt, prev: prev.tmt },
    { n: "Billets (SMS output)", plan: cur.pBillet, act: cur.billet, ach: cur.achBillet, prev: prev.billet },
    { n: "Sponge iron (DRI)", plan: cur.pDri, act: cur.dri, ach: cur.achDri, prev: prev.dri },
  ];
  const flow = [
    { k: "TMT demand", v: c.tmt }, { k: "Rolling mill", v: c.rollingMill }, { k: "Billets", v: c.billetTotal }, { k: "Liquid steel (SMS)", v: c.sms }, { k: "Sponge iron", v: c.driTotal },
  ];
  const dept = [
    { n: "Rolling mill", m: c.rollingMill, cap: capacities.rollingMill }, { n: "Steel melting shop", m: c.sms, cap: capacities.sms }, { n: "DRI plant", m: c.driTotal, cap: capacities.dri },
  ];
  const gaps = [
    { t: "Output behind plan", on: rows.some((r) => r.achievement < 95), d: rows.filter((r) => r.achievement < 95).map((r) => `${r.stage.split(" (")[0]} ${r.achievement.toFixed(1)}% of December pro-rata plan`).join(" · ") || "All stages at or above 95% of pro-rata plan" },
    { t: "Billet requirement above capacity", on: rows[1].capacityLoad > 100, d: `Plan ${fmtInt(rows[1].plan)} MT vs capacity ${fmtInt(rows[1].cap)} MT (${rows[1].capacityLoad.toFixed(1)}%)` },
    { t: "Sponge iron run-rate short of requirement", on: rows[2].forecast < rows[2].plan, d: `Run-rate projects ${fmtInt(rows[2].forecast)} MT vs requirement ${fmtInt(rows[2].plan)} MT` },
    { t: "Raw materials not covered", on: mats.some((m) => m.alert === "Reorder" || m.alert === "Critical"), d: mats.filter((m) => m.alert === "Reorder" || m.alert === "Critical").map((m) => m.name).join(", ") || "All materials covered" },
  ];

  return (
    <div className="rise">
      <PageHeader eyebrow="Plant & planning" title="Sales target → plan" lede="Plan against actual for the selected period, then the December plan that is derived from the sales targets." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stages.map((s) => <Kpi key={s.n} label={s.n} value={fmtInt(s.act)} unit="MT" delta={delta(s.act, s.prev)} tone={s.ach >= 95 ? "ok" : s.ach >= 90 ? "warn" : "bad"} sub={`${s.ach.toFixed(1)}% of ${fmtInt(s.plan)} MT plan`} />)}
        <Kpi label="Equipment downtime" value={(cur.downHours).toFixed(1)} unit="hours" delta={delta(cur.downHours, prev.downHours)} goodUp={false} sub={`${dt.length} logged stoppage${dt.length === 1 ? "" : "s"}`} />
      </div>

      <Panel className="mt-4" title="Plan vs actual" actions={<Tabs tabs={[{ id: "tmt", label: "TMT" }, { id: "billet", label: "Billets" }, { id: "dri", label: "Sponge iron" }]} value={unit} onChange={setUnit} />}>
        <ProdChart unit={unit} bare />
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Panel title="Stoppages in period" sub="Logged by shift in-charges" flush>
          <table className="tbl"><thead><tr><th>Date</th><th>Unit</th><th>Reason</th><th className="r">Minutes</th><th className="r">Lost (MT)</th></tr></thead>
            <tbody>{pg.slice.map((d) => <tr key={d.id}><td className="num whitespace-nowrap text-[12.5px]">{fmtDateLong(d.date)}</td><td>{d.unit}</td><td>{d.reason}</td><td className="r num">{d.minutes}</td><td className="r num">{d.lostMt}</td></tr>)}
              {dt.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-[var(--ink-3)]">No stoppages logged in this period.</td></tr>}</tbody></table>
          <Pager p={pg} />
        </Panel>
        <Panel title="Gap alerts" sub="Checked against the December plan" flush>
          <ul className="divide-y divide-[var(--line-soft)]">
            {gaps.map((g) => (
              <li key={g.t} className="flex items-start gap-3 px-4 py-3">
                <div className="w-[70px] shrink-0 pt-0.5">{g.on ? <StatusBadge s="High" /> : <StatusBadge s="Normal" />}</div>
                <div><div className="text-[13.5px] font-medium">{g.t}</div><div className="num text-[12px] text-[var(--ink-2)]">{g.d}</div></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel className="mt-6" title="December sales targets" sub="Editable by the planner or management. Every requirement below recalculates." flush
        actions={<button className="btn btn-sm" onClick={resetTargets} disabled={!editable}><RotateCcw size={13} /> Reset</button>}>
        <table className="tbl">
          <thead><tr><th>Product category</th><th>Basis</th><th className="r">Monthly target (MT)</th><th className="r">Per day</th><th className="r">Share</th></tr></thead>
          <tbody>
            {products.map((pr) => {
              const total = Object.values(targets).reduce((a, b) => a + b, 0);
              return (
                <tr key={pr.id}>
                  <td className="font-medium">{pr.name}</td><td className="text-[var(--ink-3)]">{pr.basis}</td>
                  <td className="r"><input type="number" min={0} step={100} className="field num w-[110px] text-right" value={targets[pr.id]} disabled={!editable} title={editable ? undefined : "Only the PPC planner or management can edit targets"} onChange={(e) => setTarget(pr.id, Number(e.target.value))} aria-label={`${pr.name} monthly target`} /></td>
                  <td className="r num">{fmtInt(targets[pr.id] / DAYS_IN_MONTH)}</td><td className="r num">{((targets[pr.id] / total) * 100).toFixed(0)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>

      <Panel className="mt-4" title="Required output by stage" sub="Back-calculated from the TMT demand using the configured norms">
        <div className="flex flex-wrap items-stretch gap-1.5 xl:flex-nowrap">
          {flow.map((f, i) => (
            <Fragment key={f.k}>
              <div className="min-w-[128px] flex-1 rounded-[4px] border border-[var(--line)] bg-[var(--brand-wash)] p-3">
                <div className="text-[11.5px] font-semibold text-[var(--brand-ink)]">{f.k}</div>
                <div className="num mt-1 text-[19px] font-semibold">{fmtInt(f.v)}<span className="ml-1 text-[11px] font-normal text-[var(--ink-3)]">MT</span></div>
                <div className="num text-[11.5px] text-[var(--ink-3)]">{fmtInt(f.v / DAYS_IN_MONTH)} / day</div>
              </div>
              {i < flow.length - 1 && <ArrowRight size={16} className="hidden shrink-0 self-center text-[var(--ink-3)] xl:block" aria-hidden />}
            </Fragment>
          ))}
        </div>
        <div className="mt-4 overflow-x-auto"><table className="tbl"><thead><tr><th>Department</th><th className="r">Monthly</th><th className="r">Daily</th><th className="r">Capacity load</th></tr></thead>
          <tbody>{dept.map((d) => <tr key={d.n}><td className="font-medium">{d.n}</td><td className="r num">{fmtInt(d.m)}</td><td className="r num">{fmtInt(d.m / DAYS_IN_MONTH)}</td><td className="r"><div className="ml-auto flex w-[130px] items-center gap-2"><Bar value={(d.m / d.cap) * 100} max={110} tone={d.m > d.cap ? "bad" : "brand"} height={5} /><span className="num w-9 text-[12px]">{((d.m / d.cap) * 100).toFixed(0)}%</span></div></td></tr>)}</tbody></table></div>
      </Panel>

      <div className="mt-4">
        <Explainer title="Production norms used in the calculation">
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Rolling yield (TMT per MT billet)"><input type="number" step={0.005} min={0.5} max={1} className="field num w-full" value={norms.rollingYield} disabled={!editable} onChange={(e) => setNorms({ ...norms, rollingYield: Number(e.target.value) || defaultNorms.rollingYield })} /></Field>
            <Field label="SMS yield (billet per MT liquid steel)"><input type="number" step={0.005} min={0.5} max={1} className="field num w-full" value={norms.smsYield} disabled={!editable} onChange={(e) => setNorms({ ...norms, smsYield: Number(e.target.value) || defaultNorms.smsYield })} /></Field>
            <Field label="DRI charged per MT liquid steel"><input type="number" step={0.01} min={0.1} max={1} className="field num w-full" value={norms.driPerSteel} disabled={!editable} onChange={(e) => setNorms({ ...norms, driPerSteel: Number(e.target.value) || defaultNorms.driPerSteel })} /></Field>
          </div>
          <p className="mt-3 text-[12.5px] text-[var(--ink-2)]">Norms are supplied and validated by SPSIL. Placeholder values are loaded so the plan calculates until the validated figures are entered.</p>
        </Explainer>
      </div>
    </div>
  );
}
