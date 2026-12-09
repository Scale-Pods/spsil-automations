"use client";
import { useMemo, useState } from "react";
import { Bar, Explainer, Field, Kpi, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { COLORS, Series } from "@/components/charts2";
import { delta } from "@/lib/agg";
import { prodDaily } from "@/lib/history";
import { bucketize } from "@/lib/agg";
import { prodStats } from "@/lib/metrics";
import { usePeriod } from "@/lib/period";
import { capacities } from "@/lib/data";
import { capacityModel, cascade, defaultCap } from "@/lib/calc";
import type { CapParams } from "@/lib/calc";
import { fmtInt } from "@/lib/format";
import { useStore } from "@/lib/store";


export default function Capacity() {
  const { targets, norms, can } = useStore();
  const per = usePeriod();
  const act = prodStats(per.from, per.to), prev = prodStats(per.prevFrom, per.prevTo);
  const dailyCap = capacities.rollingMill / 31;
  const util = useMemo(() => bucketize(prodDaily, (d) => d.date, per.from, per.to, () => ({ out: 0, cap: 0, down: 0, n: 0 }), (b, d) => { b.out += d.tmt; b.cap += dailyCap; b.down += d.downMin / 60; b.n++; }), [per.from, per.to, dailyCap]);
  const utilData = util.buckets.map((b) => ({ label: b.label, utilisation: b.cap ? +((b.out / b.cap) * 100).toFixed(1) : 0, downtime: +b.down.toFixed(1) }));
  const avgUtil = act.days ? (act.tmt / (dailyCap * act.days)) * 100 : 0, prevUtil = prev.days ? (prev.tmt / (dailyCap * prev.days)) * 100 : 0;
  const sms = cascade(targets, norms).sms;
  const [p, setP] = useState<CapParams>(defaultCap);
  const [sel, setSel] = useState("A");
  const peak = [...prodDaily].filter((d) => d.date >= per.from && d.date <= per.to).sort((a, b) => b.tmt - a.tmt)[0];
  const editable = can("edit-plan");
  const set = <K extends keyof CapParams>(k: K, v: CapParams[K]) => setP((x) => ({ ...x, [k]: v }));

  const scenarios = [
    { id: "A", name: "Scenario A — all furnaces, standard hours", p: { ...p, furnacesRunning: p.furnacesAvailable, hoursPerDay: p.hoursPerDay } },
    { id: "B", name: "Scenario B — one furnace on planned maintenance", p: { ...p, furnacesRunning: Math.max(1, p.furnacesAvailable - 1), hoursPerDay: 24 } },
    { id: "C", name: "Scenario C — two furnaces, extended hours", p: { ...p, furnacesRunning: Math.max(1, p.furnacesAvailable - 2), hoursPerDay: 24 } },
  ].map((s) => ({ ...s, m: capacityModel(s.p, sms) }));
  const cur0Feas = scenarios[0].m.feasibility;
  const cur = scenarios.find((s) => s.id === sel)!;
  const m = cur.m;
  const best = [...scenarios].sort((a, b) => a.m.utility - b.m.utility).find((s) => s.m.feasibility !== "Needs review");

  const insights: string[] = [];
  if (m.loading > 85) insights.push(`Bottleneck: steel melting loads ${m.loading.toFixed(0)}% of available heat capacity — little room for a furnace outage.`);
  if (m.powerLoad > 80) insights.push(`Utility flag: peak electrical demand reaches ${m.powerLoad.toFixed(0)}% of availability (${m.peakMw.toFixed(1)} of ${p.powerAvailMw} MW).`);
  if (!p.stagger && cur.p.furnacesRunning > 2) insights.push("Staggering furnace tap cycles could lower the simultaneous peak (indicative −8%). Toggle it below to evaluate.");
  if (best && best.id !== sel) insights.push(`${best.name.split(" — ")[0]} carries the lowest utility load among feasible options (${best.m.utility.toFixed(0)}%).`);
  if (insights.length === 0) insights.push("No bottleneck or excess-utility flag under the configured constraints.");

  const num = (k: keyof CapParams, label: string, step = 1, hint?: string) => (
    <Field label={label} hint={hint}>
      <input type="number" step={step} min={0} className="field num w-full" disabled={!editable} value={p[k] as number} onChange={(e) => set(k, Number(e.target.value) as never)} />
    </Field>
  );

  return (
    <div className="rise">
      <PageHeader eyebrow="Plant & planning" title="Capacity & utilities" lede="Rolling-mill utilisation for the selected period, and furnace, boiler and power scenarios for the current plan." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Rolling mill utilisation" value={avgUtil.toFixed(1)} unit="%" delta={delta(avgUtil, prevUtil)} tone={avgUtil > 95 ? "warn" : "brand"} sub={`${fmtInt(act.tmt)} MT on ${act.days} days`} />
        <Kpi label="Downtime" value={act.downHours.toFixed(1)} unit="hours" delta={delta(act.downHours, prev.downHours)} goodUp={false} sub={`${(act.downHours / Math.max(1, act.days)).toFixed(1)} h / day`} />
        <Kpi label="Peak day output" value={peak ? fmtInt(peak.tmt) : "—"} unit="MT" sub={peak ? peak.date : ""} />
        <Kpi label="Scenario feasibility" value={cur0Feas} sub="December plan, standard hours" />
      </div>
      <Panel className="mt-4" title="Utilisation and downtime" sub={`Rolling mill utilisation (% of nameplate) and downtime hours per ${util.gran}`}>
        <Series label="Utilisation and downtime" height={240} data={utilData} series={[{ key: "downtime", name: "Downtime (h)", color: COLORS.amber }, { key: "utilisation", name: "Utilisation (%)", kind: "line", color: COLORS.brand }]} />
      </Panel>
      <h2 className="mb-2 mt-8 text-[13px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Scenario planner</h2>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.5fr]">
        <Panel title="Equipment inputs" sub={editable ? "Edit a value to re-run every scenario." : "Read-only for this role."}>
          <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-[var(--ink-3)]">Furnace parameters</div>
          <div className="grid grid-cols-2 gap-3">
            {num("furnacesAvailable", "Number of operational furnaces")}
            {num("tonsPerHeat", "Furnace capacity / production per heat (MT)")}
            {num("cycleMin", "Heat cycle duration (min)")}
            {num("hoursPerDay", "Planned operating hours / day", 0.5, "Reduced by maintenance windows")}
          </div>
          <div className="mb-1 mt-4 text-[12px] font-semibold uppercase tracking-wide text-[var(--ink-3)]">Boiler and power parameters</div>
          <div className="grid grid-cols-2 gap-3">
            {num("boilerTph", "Boiler capacity (TPH steam)")}
            {num("powerAvailMw", "Power availability (MW)")}
            {num("mwPerFurnace", "Equipment energy per furnace (MW)", 0.5)}
            {num("baseLoadMw", "Other plant load (MW)", 0.5, "Historical consumption baseline")}
          </div>
          <label className="mt-4 flex items-start gap-2 text-[13px]"><input type="checkbox" className="mt-0.5 accent-[var(--brand)]" checked={p.stagger} disabled={!editable} onChange={(e) => set("stagger", e.target.checked)} />
            <span>Stagger furnace and boiler operation<span className="block text-[11.5px] text-[var(--ink-3)]">Operating constraints &amp; utility dependencies: furnaces not run simultaneously where operationally feasible.</span></span></label>
        </Panel>

        <div className="space-y-4">
          <Panel title="Feasibility of the current plan">
            <dl className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
              <div><dt className="text-[11.5px] text-[var(--ink-3)]">Liquid steel needed</dt><dd className="num text-[18px] font-semibold">{fmtInt(m.reqDay)} <span className="text-[11px] font-normal text-[var(--ink-3)]">MT/day</span></dd></div>
              <div><dt className="text-[11.5px] text-[var(--ink-3)]">Required heats</dt><dd className="num text-[18px] font-semibold">{m.requiredHeats.toFixed(1)}<span className="text-[11px] font-normal text-[var(--ink-3)]"> /day</span></dd></div>
              <div><dt className="text-[11.5px] text-[var(--ink-3)]">Heats available</dt><dd className="num text-[18px] font-semibold">{m.heatsAvailable.toFixed(1)}<span className="text-[11px] font-normal text-[var(--ink-3)]"> /day</span></dd></div>
              <div><dt className="text-[11.5px] text-[var(--ink-3)]">Feasibility</dt><dd className="mt-1"><StatusBadge s={m.feasibility} /></dd></div>
            </dl>
          </Panel>

          <Panel title="Scenario comparison" flush sub="Select a row to load it into the metrics below.">
            <table className="tbl">
              <thead><tr><th></th><th>Scenario</th><th className="r">Furnaces running</th><th className="r">Required heats / capacity</th><th className="r">Utility load</th><th>Feasibility</th></tr></thead>
              <tbody>
                {scenarios.map((s) => (
                  <tr key={s.id} onClick={() => setSel(s.id)} className="cursor-pointer" style={sel === s.id ? { background: "var(--brand-wash)" } : undefined}>
                    <td className="w-8"><input type="radio" name="sc" checked={sel === s.id} onChange={() => setSel(s.id)} className="accent-[var(--brand)]" aria-label={s.name} /></td>
                    <td className="min-w-[230px] font-medium">{s.name.split(" — ")[0]}<div className="text-[11.5px] font-normal text-[var(--ink-3)]">{s.name.split(" — ")[1]}</div></td>
                    <td className="r num">{s.p.furnacesRunning} × {s.p.hoursPerDay} h</td>
                    <td className="r num">{s.m.requiredHeats.toFixed(1)} / {s.m.heatsAvailable.toFixed(1)}</td>
                    <td className="r num">{s.m.utility.toFixed(0)}%</td>
                    <td><StatusBadge s={s.m.feasibility} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1fr_1fr]">
        <Panel title="Furnace utilisation"><div className="num text-[28px] font-semibold">{m.loading.toFixed(0)}%</div><div className="my-2"><Bar value={m.loading} max={110} mark={100} tone={m.loading > 100 ? "bad" : m.loading > 85 ? "amber" : "brand"} height={10} /></div><p className="text-[12.5px] text-[var(--ink-2)]">Planned capacity loading based on configured active heats.</p></Panel>
        <Panel title="Boiler / power indicators"><div className="num text-[28px] font-semibold">{m.utility.toFixed(0)}%</div><div className="my-2"><Bar value={m.utility} max={110} mark={100} tone={m.utility > 100 ? "bad" : m.utility > 90 ? "amber" : "brand"} height={10} /></div><p className="text-[12.5px] text-[var(--ink-2)]">Peak electrical {m.powerLoad.toFixed(0)}% ({m.peakMw.toFixed(1)} MW) · steam {m.steamLoad.toFixed(0)}% ({m.steam.toFixed(1)} TPH).</p></Panel>
        <Panel title="Planner observations" sub="Rule-based on the inputs"><ul className="space-y-2 text-[12.5px] text-[var(--ink-2)]">{insights.map((t) => <li key={t} className="flex gap-2"><span className="mt-[6px] h-[5px] w-[5px] shrink-0 bg-[var(--amber)]" />{t}</li>)}</ul></Panel>
      </div>

      <div className="mt-4">
        <Explainer title="Scope and limits of these recommendations">
          <p className="text-[13px] text-[var(--ink-2)]">Scenarios compare required heats against furnace capacity and utility headroom, flag bottlenecks and excess utility consumption, and evaluate staggered furnace and boiler operation where operationally feasible. They are planning recommendations: the platform does not start, stop or control furnaces, boilers or machinery, and there is no direct PLC/SCADA control. Recommendations are validated and approved by SPSIL&apos;s technical and operations teams.</p>
        </Explainer>
      </div>
    </div>
  );
}
