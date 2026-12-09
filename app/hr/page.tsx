"use client";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import { COLORS, HBars, Series } from "@/components/charts2";
import { Select } from "@/components/fields";
import { Drawer } from "@/components/Drawer";
import { Pager, usePaged } from "@/components/Pager";
import { Kpi, PageHeader, Panel, Spark, StatusBadge } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { fmtInt } from "@/lib/format";
import { departments, employees, empScore, kpiRange, kraPct, monthName, monthsIn, status } from "@/lib/hr";
import { usePeriod } from "@/lib/period";

const sc = (n: number) => (n >= 95 ? COLORS.brand : n >= 90 ? "#3f7ab0" : n >= 80 ? COLORS.amber : COLORS.bad);

function Page() {
  const { user } = useAuth();
  const lockDept = user?.role === "depthead" ? user.dept : undefined;
  const p = usePeriod();
  const router = useRouter();
  const openId = useSearchParams().get("emp");
  const [dept, setDept] = useState("All"); const [st, setSt] = useState("All"); const [q, setQ] = useState("");
  const months = monthsIn(p.from, p.to);
  const scope = useMemo(() => employees.filter((e) => !lockDept || e.dept === lockDept), [lockDept]);
  const scored = useMemo(() => scope.map((e) => ({ e, s: empScore(e, months) })), [scope, months]);
  const rows = useMemo(() => scored.filter(({ e, s }) => (dept === "All" || e.dept === dept) && (st === "All" || status(s) === st) && (!q.trim() || `${e.name} ${e.role} ${e.id}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.s - b.s), [scored, dept, st, q]);
  const pg = usePaged(rows, 12);
  const avg = scored.reduce((a, x) => a + x.s, 0) / (scored.length || 1);
  const by = (k: "Achieved" | "On Track" | "Review" | "At Risk") => scored.filter((x) => status(x.s) === k).length;
  const deptBars = (lockDept ? [lockDept] : departments).map((d) => { const l = scored.filter((x) => x.e.dept === d); return { name: d, value: +(l.reduce((a, x) => a + x.s, 0) / (l.length || 1)).toFixed(1), n: l.length }; }).filter((d) => d.n).map((d) => ({ ...d, color: sc(d.value) }));
  const trend = useMemo(() => Array.from({ length: 9 }, (_, mi) => { const l = scope.filter((e) => dept === "All" || e.dept === dept); return { label: monthName(mi), score: +(l.reduce((a, e) => a + empScore(e, [mi]), 0) / (l.length || 1)).toFixed(1) }; }), [scope, dept]);
  const cur = scope.find((e) => e.id === openId) ?? null;
  const curTrend = cur ? Array.from({ length: 9 }, (_, mi) => ({ label: monthName(mi), score: +empScore(cur, [mi]).toFixed(1) })) : [];

  return (
    <div className="rise">
      <PageHeader eyebrow="People performance" title={lockDept ? `${lockDept} scorecard` : "Scorecards"} lede={lockDept ? "Your department only." : "KRA / KPI achievement from SAP and operational records, for the months in the selected period."} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Average score" value={avg.toFixed(1)} unit="%" tone={avg >= 95 ? "ok" : "warn"} sub={`${scored.length} employees · ${months.length} month${months.length === 1 ? "" : "s"}`} />
        <Kpi label="Achieved (95%+)" value={by("Achieved")} tone="ok" sub={`${by("On Track")} on track (90–95%)`} />
        <Kpi label="Review (80–90%)" value={by("Review")} tone="warn" sub="Needs manager conversation" />
        <Kpi label="At risk (<80%)" value={by("At Risk")} tone={by("At Risk") ? "bad" : "ok"} sub="Escalate to department head" />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Department score" sub="Click a bar to filter the table">
          <HBars label="Department score" data={deptBars} fmt={(n) => `${n}%`} width={96} onBar={(n) => { setDept(n); pg.setPage(1); }} />
        </Panel>
        <Panel title={`Score trend · ${dept === "All" ? "all departments" : dept}`} sub="Average KPI achievement by month, FY 2026-27">
          <Series label="Score trend" height={Math.max(150, deptBars.length * 30 + 20)} data={trend} yDomain={[80, 100]} series={[{ key: "score", name: "Score (%)", kind: "line", color: COLORS.brand }]} tipFmt={(v) => `${v}%`} />
        </Panel>
      </div>
      <Panel className="mt-4" title="Employee scorecards" sub={`${rows.length} employees · click a row for KPI-level detail`} flush
        actions={<>
          <div className="relative"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-3)]" /><input className="field w-[190px] pl-8" placeholder="Search name, role…" value={q} onChange={(e) => { setQ(e.target.value); pg.setPage(1); }} aria-label="Search employees" /></div>
          {!lockDept && <Select className="field" value={dept} onChange={(e) => { setDept(e.target.value); pg.setPage(1); }} aria-label="Department"><option value="All">All departments</option>{departments.map((d) => <option key={d}>{d}</option>)}</Select>}
          <Select className="field" value={st} onChange={(e) => { setSt(e.target.value); pg.setPage(1); }} aria-label="Status"><option value="All">Any status</option>{["Achieved", "On Track", "Review", "At Risk"].map((d) => <option key={d}>{d}</option>)}</Select>
        </>}>
        <table className="tbl">
          <thead><tr><th>Employee</th><th>Department</th><th className="r">Score</th><th>Status</th><th>6-month trend</th><th className="r">Open actions</th></tr></thead>
          <tbody>
            {pg.slice.map(({ e, s }) => (
              <tr key={e.id} className="cursor-pointer hover:bg-[#f6f8fa]" onClick={() => router.replace(`/hr?emp=${e.id}`)}>
                <td className="font-medium">{e.name}<div className="text-[11.5px] font-normal text-[var(--ink-3)]">{e.role} · <span className="num">{e.id}</span></div></td><td>{e.dept}</td>
                <td className="r num font-semibold">{s.toFixed(1)}%</td><td><StatusBadge s={status(s)} /></td>
                <td><Spark data={[3, 4, 5, 6, 7, 8].map((m) => empScore(e, [m]))} tone={s >= 95 ? "ok" : s >= 90 ? "brand" : s >= 80 ? "warn" : "bad"} /></td>
                <td className="r num">{e.pending.length || "—"}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-[var(--ink-3)]">No employees match.</td></tr>}
          </tbody>
        </table>
        <Pager p={pg} />
      </Panel>

      <Drawer open={!!cur} onClose={() => router.replace("/hr")} title={cur?.name ?? ""} sub={cur && `${cur.role} · ${cur.dept} · reports to ${cur.manager}`} width={680}>
        {cur && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <Kpi label={`Score · ${p.label}`} value={empScore(cur, months).toFixed(1)} unit="%" tone={empScore(cur, months) >= 90 ? "ok" : "bad"} />
              <Kpi label="Status" value={<StatusBadge s={status(empScore(cur, months))} />} />
              <Kpi label="Open actions" value={cur.pending.length} />
            </div>
            <Panel title="Score by month"><Series label="Monthly score" height={190} data={curTrend} yDomain={[70, 105]} series={[{ key: "score", name: "Score (%)", kind: "line", color: COLORS.brand }]} tipFmt={(v) => `${v}%`} /></Panel>
            <Panel title="KPIs" flush>
              <table className="tbl"><thead><tr><th>KPI</th><th className="r">Target</th><th className="r">Actual</th><th className="r">Achv.</th><th>Status</th><th>Trend</th></tr></thead>
                <tbody>{cur.kras.map((k) => { const r = kpiRange(k, months); return <tr key={k.kpi}><td className="font-medium">{k.kpi}<div className="text-[11.5px] font-normal text-[var(--ink-3)]">{k.kra}{k.lowerIsBetter ? " · lower is better" : ""}</div></td><td className="r num">{k.target} {k.unit === "%" ? "%" : ""}</td><td className="r num">{r.actual >= 100 ? fmtInt(r.actual) : r.actual.toFixed(1)}</td><td className="r num font-semibold">{r.pct.toFixed(1)}%</td><td><StatusBadge s={status(r.pct)} /></td><td><Spark data={[3, 4, 5, 6, 7, 8].map((m) => kraPct(k, m))} tone={r.pct >= 95 ? "ok" : r.pct >= 90 ? "brand" : "warn"} w={70} /></td></tr>; })}</tbody></table>
            </Panel>
            <Panel title="Open actions">
              {cur.pending.length ? <ul className="list-disc space-y-1 pl-5 text-[13px]">{cur.pending.map((t) => <li key={t}>{t}</li>)}</ul> : <p className="text-[13px] text-[var(--ink-3)]">No open actions.</p>}
            </Panel>
            <Link className="btn btn-sm" href="/hr/mapping">View responsibility mapping</Link>
          </div>
        )}
      </Drawer>
    </div>
  );
}
export default function HrPage() { return <Suspense><Page /></Suspense>; }
