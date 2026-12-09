"use client";
import { Select, DateField } from "@/components/fields";
import { useMemo, useState } from "react";
import { Badge, Bullets, Callout, PageHeader, Panel, Stat } from "@/components/ui";
import { hrOutcomes, nextSteps, phases, ppcOutcomes } from "@/lib/data";
import { addDays, fmtDate, fmtDateLong } from "@/lib/format";

type Mode = "min" | "max";
type St = "Not started" | "In progress" | "Complete";
const stTone = { "Not started": "neutral", "In progress": "brand", Complete: "ok" } as const;

export default function Roadmap() {
  const [start, setStart] = useState("2027-01-04");
  const [mode, setMode] = useState<Mode>("max");
  const [status, setStatus] = useState<Record<string, St>>({});
  const [done, setDone] = useState<number[]>([]);
  const [open, setOpen] = useState<string | null>("P1");

  const plan = useMemo(() => {
    const dur = (p: (typeof phases)[number]) => (mode === "min" ? p.minWeeks : p.maxWeeks);
    const s: Record<string, number> = { P1: 0 };
    s.P2 = dur(phases[0]);
    s.P3 = s.P2 + dur(phases[1]);
    s.P4 = s.P3 + dur(phases[2]) - 1; // overlaps where feasible
    s.P5 = s.P4 + dur(phases[3]);
    const end = s.P5 + dur(phases[4]);
    const t0 = new Date(start + "T00:00:00");
    const rows = phases.map((p) => ({ ...p, w: dur(p), s: s[p.id], d0: addDays(t0, s[p.id] * 7), d1: addDays(t0, (s[p.id] + dur(p)) * 7 - 1) }));
    const goLive = addDays(t0, end * 7);
    return { rows, total: end, goLive, hyperEnd: addDays(goLive, 21) };
  }, [start, mode]);

  const pctDone = (plan.rows.filter((r) => (status[r.id] ?? "Not started") === "Complete").length / plan.rows.length) * 100;

  return (
    <div className="rise">
      <PageHeader eyebrow="Platform" title="Implementation roadmap & next steps"
        lede="A phased 3–4 month implementation programme (indicative 12–16 weeks). Exact sequencing depends on data readiness, SAP connectivity and timely participation by SPSIL stakeholders." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Programme length" value={plan.total} unit="weeks" sub={mode === "min" ? "Fastest indicative path" : "Longest indicative path"} />
        <Stat label="Planned go-live" value={fmtDate(plan.goLive)} sub={fmtDateLong(plan.goLive)} />
        <Stat label="Hypercare" value="21" unit="days" sub={`to ${fmtDateLong(plan.hyperEnd)} — support & AMC start after`} />
        <Stat label="Phases complete" value={`${plan.rows.filter((r) => (status[r.id] ?? "") === "Complete").length}/5`} sub={`${pctDone.toFixed(0)}% of programme`} />
      </div>

      <Panel className="mt-4" title="Timeline" flush
        actions={<>
          <label className="flex items-center gap-1.5 text-[12px] text-[var(--ink-3)]">Project start <DateField className="" value={start} onChange={setStart} aria-label="Project start date" /></label>
          <div className="flex overflow-hidden rounded-[4px] border border-[var(--line)] text-[12.5px]" role="group" aria-label="Duration">
            {(["min", "max"] as Mode[]).map((m) => <button key={m} aria-pressed={mode === m} className={`h-8 px-3 ${mode === m ? "bg-[var(--brand)] text-white" : "bg-white text-[var(--ink-2)] hover:bg-[var(--brand-wash)]"}`} onClick={() => setMode(m)}>{m === "min" ? "Shortest" : "Longest"}</button>)}
          </div>
        </>}>
        <div className="overflow-x-auto p-4">
          <div className="min-w-[760px]">
            <div className="ml-[236px] grid text-[11px] text-[var(--ink-3)]" style={{ gridTemplateColumns: `repeat(${plan.total + 3}, minmax(0,1fr))` }}>
              {Array.from({ length: plan.total + 3 }, (_, i) => <div key={i} className="num border-l border-[var(--line-soft)] pl-1">{i < plan.total ? `W${i + 1}` : i === plan.total ? "HC" : ""}</div>)}
            </div>
            {plan.rows.map((r) => (
              <div key={r.id} className="flex items-center border-t border-[var(--line-soft)] py-2">
                <button className="w-[236px] shrink-0 pr-3 text-left" onClick={() => setOpen(open === r.id ? null : r.id)}>
                  <div className="text-[13px] font-semibold">{r.name}</div>
                  <div className="num text-[11.5px] text-[var(--ink-3)]">{fmtDate(r.d0)} – {fmtDate(r.d1)} · {r.w} wk{r.overlap ? " · overlaps" : ""}</div>
                </button>
                <div className="relative grid flex-1" style={{ gridTemplateColumns: `repeat(${plan.total + 3}, minmax(0,1fr))`, height: 26 }}>
                  <div className="absolute inset-y-0 rounded-[3px]" style={{ left: `${(r.s / (plan.total + 3)) * 100}%`, width: `${(r.w / (plan.total + 3)) * 100}%`, background: (status[r.id] ?? "Not started") === "Complete" ? "var(--ok)" : (status[r.id] ?? "Not started") === "In progress" ? "var(--brand)" : "#9db8d2" }} />
                </div>
              </div>
            ))}
            <div className="flex items-center border-t border-[var(--line-soft)] py-2">
              <div className="w-[236px] shrink-0 pr-3"><div className="text-[13px] font-semibold">Post-go-live hypercare</div><div className="num text-[11.5px] text-[var(--ink-3)]">21 days</div></div>
              <div className="relative flex-1" style={{ height: 26 }}><div className="absolute inset-y-0 rounded-[3px] bg-[var(--amber)]" style={{ left: `${(plan.total / (plan.total + 3)) * 100}%`, width: `${(3 / (plan.total + 3)) * 100}%` }} /></div>
            </div>
          </div>
        </div>
      </Panel>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {plan.rows.map((r) => (
          <Panel key={r.id} title={r.name} sub={`${r.minWeeks === r.maxWeeks ? r.minWeeks : `${r.minWeeks}–${r.maxWeeks}`} weeks${r.overlap ? " (overlapping where feasible)" : ""}`}
            actions={<Select className="field" value={status[r.id] ?? "Not started"} onChange={(e) => setStatus((s) => ({ ...s, [r.id]: e.target.value as St }))} aria-label={`${r.name} status`}><option>Not started</option><option>In progress</option><option>Complete</option></Select>}>
            <Bullets items={r.items} />
            <div className="mt-3"><Badge tone={stTone[status[r.id] ?? "Not started"]}>{status[r.id] ?? "Not started"}</Badge></div>
          </Panel>
        ))}
        <Panel title="Post-Go-Live Hypercare" sub="21 days"><p className="text-[13px] text-[var(--ink-2)]">Hands-on support after production deployment. Baseline measurements are established before deployment and progress is reviewed at <strong>30, 60 and 90 days</strong> after go-live.</p>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-[13px]">{[30, 60, 90].map((d) => <div key={d} className="rounded-[4px] border border-[var(--line)] p-2"><dt className="text-[11.5px] text-[var(--ink-3)]">{d}-day review</dt><dd className="num font-semibold">{fmtDate(addDays(plan.goLive, d))}</dd></div>)}</dl></Panel>
      </div>

      <Panel className="mt-4" title="Next steps" sub={`${done.length} of ${nextSteps.length} complete`}>
        <ol className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {nextSteps.map((t, i) => (
            <li key={t} className={`border-t-2 pt-2 ${done.includes(i) ? "border-[var(--ok)]" : "border-[var(--brand)]"}`}>
              <label className="flex cursor-pointer items-start gap-2"><input type="checkbox" className="mt-1 accent-[var(--brand)]" checked={done.includes(i)} onChange={() => setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))} />
                <span><span className="num block text-[11.5px] text-[var(--ink-3)]">{String(i + 1).padStart(2, "0")}</span><span className={`text-[13.5px] font-semibold ${done.includes(i) ? "text-[var(--ink-3)] line-through" : ""}`}>{t}</span></span></label>
            </li>
          ))}
        </ol>
      </Panel>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Panel title="PPC outcomes"><Bullets items={ppcOutcomes} /></Panel>
        <Panel title="HR outcomes"><Bullets items={hrOutcomes} /></Panel>
      </div>
      <div className="mt-4"><Callout title="Measurement note:">baseline measurements will be established before deployment and progress reviewed at 30, 60 and 90 days after go-live. No predetermined savings, energy reductions or production improvements are promised.</Callout></div>
      <blockquote className="mt-4 border-l-[3px] border-[var(--amber)] bg-white px-4 py-3 text-[14px] text-[var(--ink-2)]">“Connect business demand to production planning. Connect operational performance to employee accountability. Build a more intelligent and measurable operating environment.”</blockquote>
    </div>
  );
}
