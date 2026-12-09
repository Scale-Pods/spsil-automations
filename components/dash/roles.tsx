"use client";
import Link from "next/link";
import { useMemo } from "react";
import { HBars, COLORS, Series } from "@/components/charts2";
import { useAudits } from "@/components/audit/AuditContext";
import { useCrr } from "@/components/crr/CrrContext";
import { Badge, Kpi, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { bucketize, delta } from "@/lib/agg";
import { exceptionsFor } from "@/lib/access";
import { materialRows } from "@/lib/calc";
import { materials } from "@/lib/data";
import { fmtDateLong, fmtInt, TODAY } from "@/lib/format";
import { departments, employees, empScore, monthsIn, status } from "@/lib/hr";
import { customers, inRange, leadsSeed } from "@/lib/history";
import { crore, lakh, poStats, prodStats, salesStats, weighStats } from "@/lib/metrics";
import { usePeriod } from "@/lib/period";
import { runAudit } from "@/lib/audit-engine";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { ExceptionPanel, ProdChart, SalesChart } from "./shared";

const greet = () => "Good morning";
function Head({ title, lede }: { title: string; lede: string }) {
  const { user } = useAuth();
  return <PageHeader eyebrow={`${greet()}, ${user?.name.split(" ")[0]} · ${fmtDateLong(TODAY)}`} title={title} lede={lede} />;
}
function hrScore(months: number[], dept?: string) {
  const list = employees.filter((e) => !dept || e.dept === dept);
  return { list, avg: list.reduce((a, e) => a + empScore(e, months), 0) / (list.length || 1) };
}

// ----------------------------------------------------------------- Management
export function ManagementHome() {
  const p = usePeriod();
  const { exceptions, tolerance } = useStore();
  const cur = prodStats(p.from, p.to), prev = prodStats(p.prevFrom, p.prevTo);
  const s = salesStats(p.from, p.to), sp = salesStats(p.prevFrom, p.prevTo);
  const w = weighStats(p.from, p.to, tolerance);
  const mats = materialRows();
  const toOrder = mats.filter((m) => m.alert === "Reorder" || m.alert === "Critical").length;
  const months = monthsIn(p.from, p.to);
  const hr = hrScore(months);
  const deptBars = departments.map((d) => ({ name: d, value: +hrScore(months, d).avg.toFixed(1) })).map((d) => ({ ...d, color: d.value >= 95 ? COLORS.brand : d.value >= 90 ? "#3f7ab0" : "#9db8d2" }));
  const topCust = useMemo(() => { const m = new Map<string, number>(); s.rows.forEach((o) => m.set(o.customerId, (m.get(o.customerId) ?? 0) + o.value)); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, v]) => ({ c: customers.find((c) => c.id === id)!, v })); }, [s.rows]);
  return (
    <div className="rise">
      <Head title="Management overview" lede="Production, sales, materials, weighbridge and people performance for the selected period." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi label="TMT output" value={fmtInt(cur.tmt)} unit="MT" delta={delta(cur.tmt, prev.tmt)} href="/ppc/planning" tone={cur.achTmt >= 95 ? "ok" : "warn"} sub={`${cur.achTmt.toFixed(1)}% of plan · plan ${fmtInt(cur.pTmt)} MT`} />
        <Kpi label="Orders booked" value={fmtInt(s.mt)} unit="MT" delta={delta(s.mt, sp.mt)} href="/sales/analytics" sub={`${crore(s.value)} · ${s.orders} orders · ${s.ach.toFixed(0)}% of target`} />
        <Kpi label="Materials to order" value={toOrder} unit={`of ${mats.length}`} href="/ppc/materials" tone={toOrder ? "bad" : "ok"} sub="Below lead-time cover or safety stock" />
        <Kpi label="Weighbridge variances" value={w.alerts.length} href="/ppc/weighbridge" tone={w.open.length ? "bad" : "neutral"} sub={`${w.open.length} open · ${w.rows.length} vehicles weighed`} />
        <Kpi label="Average KPI score" value={hr.avg.toFixed(1)} unit="%" href="/hr" tone={hr.avg >= 95 ? "ok" : "warn"} sub={`${hr.list.filter((e) => empScore(e, months) < 90).length} employees below 90%`} />
        <Kpi label="Open exceptions" value={exceptions.length} href="#attention" tone={exceptions.length ? "warn" : "ok"} sub="Across plan, materials and plant" />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2"><ProdChart /><SalesChart /></div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.3fr_1fr]" id="attention">
        <ExceptionPanel items={exceptions} />
        <Panel title="Department KPI score" sub="Average achievement in the period" actions={<Link className="btn btn-sm" href="/hr">Scorecards</Link>}><HBars label="Department score" data={deptBars} fmt={(n) => `${n}%`} width={96} /></Panel>
      </div>
      <Panel className="mt-4" title="Top customers by order value" flush actions={<Link className="btn btn-sm" href="/sales/customers">All customers</Link>}>
        <table className="tbl"><thead><tr><th>Customer</th><th>Region</th><th>Product</th><th>Salesperson</th><th className="r">Order value</th></tr></thead>
          <tbody>{topCust.map(({ c, v }) => <tr key={c.id}><td className="font-medium"><Link className="hover:underline" href={`/sales/customers?id=${c.id}`}>{c.name}</Link></td><td>{c.city}</td><td>{c.product}</td><td>{c.salesperson}</td><td className="r num">{lakh(v)}</td></tr>)}</tbody></table>
      </Panel>
    </div>
  );
}

// ----------------------------------------------------------------- PPC planner
export function PpcHome() {
  const p = usePeriod();
  const { exceptions, role, tolerance } = useStore();
  const cur = prodStats(p.from, p.to), prev = prodStats(p.prevFrom, p.prevTo);
  const w = weighStats(p.from, p.to, tolerance);
  const mats = materialRows();
  return (
    <div className="rise">
      <Head title="Plant & planning desk" lede="Output against plan for each unit, equipment downtime, material cover and weighbridge exceptions." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="TMT output" value={fmtInt(cur.tmt)} unit="MT" delta={delta(cur.tmt, prev.tmt)} href="/ppc/planning" tone={cur.achTmt >= 95 ? "ok" : "warn"} sub={`${cur.achTmt.toFixed(1)}% of plan`} />
        <Kpi label="Billet output" value={fmtInt(cur.billet)} unit="MT" delta={delta(cur.billet, prev.billet)} href="/ppc/planning" tone={cur.achBillet >= 95 ? "ok" : "warn"} sub={`${cur.achBillet.toFixed(1)}% of plan`} />
        <Kpi label="Sponge iron output" value={fmtInt(cur.dri)} unit="MT" delta={delta(cur.dri, prev.dri)} href="/ppc/planning" tone={cur.achDri >= 95 ? "ok" : "warn"} sub={`${cur.achDri.toFixed(1)}% of plan`} />
        <Kpi label="Downtime" value={cur.downHours.toFixed(1)} unit="hours" delta={delta(cur.downHours, prev.downHours)} goodUp={false} href="/ppc/capacity" sub={`${(cur.downHours / Math.max(1, cur.days)).toFixed(1)} h / day`} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2"><ProdChart /><ProdChart unit="billet" /></div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <ExceptionPanel items={exceptionsFor(role, exceptions)} title="Plant exceptions" />
        <Panel title="Raw-material cover" sub="Days of cover vs supplier lead time" actions={<Link className="btn btn-sm" href="/ppc/materials">Materials</Link>}>
          <HBars label="Material cover in days" fmt={(n) => `${n} d`} width={130} data={mats.map((m) => ({ name: m.name, value: +m.coverageDays.toFixed(1), color: m.alert === "Normal" ? COLORS.ok : m.alert === "Monitor" ? COLORS.amber : COLORS.bad }))} />
          <p className="mt-2 text-[12px] text-[var(--ink-3)]">{w.open.length} weighbridge variance alerts open in this period.</p>
        </Panel>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------- Purchase
export function PurchaseHome() {
  const p = usePeriod();
  const { exceptions, role, actions } = useStore();
  const ps = poStats(p.from, p.to), pp = poStats(p.prevFrom, p.prevTo);
  const mats = materialRows();
  const pending = actions.filter((a) => a.stage === "Recommendation prepared");
  const toOrder = mats.filter((m) => m.alert === "Reorder" || m.alert === "Critical");
  const spendBy = useMemo(() => materials.map((m) => ({ name: m.name, value: ps.rows.filter((r) => r.materialId === m.id).reduce((a, r) => a + r.value, 0) })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value).map((x) => ({ ...x, value: +(x.value / 1e5).toFixed(1) })), [ps.rows]);
  const { buckets } = useMemo(() => bucketize(ps.rows, (r) => r.orderedOn, p.from, p.to, () => ({ spend: 0 }), (b, r) => { b.spend += r.value / 1e5; }), [ps.rows, p.from, p.to]);
  return (
    <div className="rise">
      <Head title="Procurement desk" lede="Material requirements, approvals waiting for you, purchase orders and supplier delivery performance." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Approvals waiting" value={pending.length} href="/ppc/materials" tone={pending.length ? "warn" : "ok"} sub="Recommendations prepared by the system" />
        <Kpi label="Materials to order" value={toOrder.length} unit={`of ${mats.length}`} href="/ppc/materials" tone={toOrder.length ? "bad" : "ok"} sub={toOrder.map((m) => m.name).join(", ") || "All covered"} />
        <Kpi label="Purchase spend" value={lakh(ps.spend).replace("₹", "₹")} delta={delta(ps.spend, pp.spend)} sub={`${ps.count} POs raised`} />
        <Kpi label="On-time delivery" value={ps.onTime.toFixed(0)} unit="%" delta={delta(ps.onTime, pp.onTime)} tone={ps.onTime >= 90 ? "ok" : "warn"} sub={`${ps.late} late receipts`} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Purchase spend over time" sub="₹ lakh by PO date"><Series label="Purchase spend" height={240} data={buckets.map((b) => ({ ...b, spend: +b.spend.toFixed(1) }))} series={[{ key: "spend", name: "Spend (₹ L)", color: COLORS.brand }]} /></Panel>
        <Panel title="Spend by material" sub="₹ lakh in the period" actions={<Link className="btn btn-sm" href="/ppc/materials">Materials</Link>}><HBars label="Spend by material" data={spendBy} fmt={(n) => `₹${n}L`} width={130} /></Panel>
      </div>
      <div className="mt-4"><ExceptionPanel items={exceptionsFor(role, exceptions)} title="Your exceptions" /></div>
    </div>
  );
}

// ----------------------------------------------------------------- Finance
export function FinanceHome() {
  const p = usePeriod();
  const { records } = useAudits();
  const { tolerance } = useStore();
  const rows = useMemo(() => records.filter((r) => inRange(r.date, p.from, p.to)).map((r) => ({ r, run: runAudit(r.side, r.data) })), [records, p.from, p.to]);
  const all = useMemo(() => records.map((r) => ({ r, run: runAudit(r.side, r.data) })), [records]);
  const pass = rows.filter((x) => x.run.status === "MATCH").length;
  const awaiting = all.filter((x) => !x.r.decision && x.run.status !== "MATCH");
  const w = weighStats(p.from, p.to, tolerance);
  const s = salesStats(p.from, p.to), ps = poStats(p.from, p.to);
  const { buckets } = useMemo(() => bucketize(w.alerts, (t) => t.date, p.from, p.to, () => ({ mt: 0 }), (b, t) => { b.mt += Math.abs(t.netMt - t.expectedMt); }), [w.alerts, p.from, p.to]);
  return (
    <div className="rise">
      <Head title="Audit & finance desk" lede="Document verification results, items waiting for your decision and weight variances that carry money." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Audits in period" value={rows.length} href="/modules/audit-checker/history" sub={`${pass} clean · ${rows.length - pass} with issues`} />
        <Kpi label="Waiting for your decision" value={awaiting.length} href="/modules/audit-checker/history" tone={awaiting.length ? "warn" : "ok"} sub={`${awaiting.filter((x) => x.run.status === "CRITICAL").length} critical`} />
        <Kpi label="Weight variance" value={w.varMt.toFixed(1)} unit="MT" href="/ppc/weighbridge" sub={`${w.alerts.length} tickets beyond ±${tolerance}%`} />
        <Kpi label="Orders booked / POs raised" value={crore(s.value)} sub={`Purchases ${crore(ps.spend)}`} href="/sales/analytics" />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Weight variance over time" sub="MT beyond tolerance"><Series label="Weight variance" height={240} data={buckets.map((b) => ({ ...b, mt: +b.mt.toFixed(1) }))} series={[{ key: "mt", name: "Variance (MT)", color: COLORS.bad }]} /></Panel>
        <Panel title="Audits waiting for a decision" flush actions={<Link className="btn btn-sm" href="/modules/audit-checker/history">History</Link>}>
          <table className="tbl"><thead><tr><th>Reference</th><th>Party</th><th>Status</th></tr></thead>
            <tbody>{awaiting.slice(0, 8).map(({ r, run }) => <tr key={r.id}><td className="num font-medium whitespace-nowrap">{r.ref}<div className="text-[11px] font-normal text-[var(--ink-3)]">{r.side}</div></td><td>{r.party}</td><td><StatusBadge s={run.status} /></td></tr>)}</tbody></table>
        </Panel>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------- Sales
export function SalesHome() {
  const p = usePeriod();
  const { user } = useAuth();
  const owner = user?.owner;
  const { customers: mine, predictions } = useCrr();
  const s = salesStats(p.from, p.to, owner), sp = salesStats(p.prevFrom, p.prevTo, owner);
  const myLeads = leadsSeed.filter((l) => l.owner === owner);
  const open = myLeads.filter((l) => !["Won", "Lost"].includes(l.stage));
  const pipeline = open.reduce((a, l) => a + l.value, 0);
  const today = mine.filter((c) => c.followUpToday);
  const due = predictions.filter((x) => x.predictedDate <= "2026-12-16").length;
  const won = myLeads.filter((l) => l.stage === "Won" && inRange(l.created, p.from, p.to)).length;
  const next = [...open].filter((l) => l.nextAction).sort((a, b) => a.nextAction!.localeCompare(b.nextAction!)).slice(0, 7);
  return (
    <div className="rise">
      <Head title="My sales desk" lede={`Your accounts only: ${mine.length} customers and ${myLeads.length} leads assigned to ${owner}.`} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi label="My orders booked" value={fmtInt(s.mt)} unit="MT" delta={delta(s.mt, sp.mt)} href="/sales/analytics" sub={`${crore(s.value)} · ${s.orders} orders`} />
        <Kpi label="Against my target" value={s.ach.toFixed(0)} unit="%" tone={s.ach >= 95 ? "ok" : "warn"} href="/sales/analytics" sub={`Target ${fmtInt(s.target)} MT for the period`} />
        <Kpi label="Open pipeline" value={lakh(pipeline).replace("₹", "₹")} href="/sales/leads" sub={`${open.length} active leads · ${won} won in period`} />
        <Kpi label="Follow-ups due today" value={today.length} href="/modules/crr/outreach" tone={today.length ? "warn" : "ok"} sub="Reorder reminders scheduled" />
        <Kpi label="Reorders due within 7 days" value={due} href="/modules/crr/predictions" sub="From customer buying cycle" />
        <Kpi label="Pending quotations" value={mine.filter((c) => c.status === "Pending Quote").length} href="/modules/crr/requirements" tone="warn" sub="Waiting for your pricing" />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <SalesChart owner={owner} title="My orders booked" />
        <Panel title="Next actions on my leads" flush actions={<Link className="btn btn-sm" href="/sales/leads">All leads</Link>}>
          <table className="tbl"><thead><tr><th>Lead</th><th>Stage</th><th>Next action</th></tr></thead>
            <tbody>{next.map((l) => <tr key={l.id}><td className="font-medium"><Link className="hover:underline" href={`/sales/leads?id=${l.id}`}>{l.company}</Link><div className="text-[11.5px] font-normal text-[var(--ink-3)]">{l.product} · {l.qty} MT</div></td><td><Badge tone="brand">{l.stage}</Badge></td><td className={`num whitespace-nowrap ${l.nextAction! < "2026-12-09" ? "font-semibold text-[var(--bad)]" : ""}`}>{fmtDateLong(l.nextAction!)}</td></tr>)}</tbody></table>
        </Panel>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------- HR / dept head
export function HrHome() {
  const p = usePeriod();
  const { user } = useAuth();
  const dept = user?.role === "depthead" ? user.dept : undefined;
  const months = monthsIn(p.from, p.to);
  const { list, avg } = hrScore(months, dept);
  const scored = list.map((e) => ({ e, s: empScore(e, months) })).sort((a, b) => a.s - b.s);
  const atRisk = scored.filter((x) => status(x.s) === "At Risk" || status(x.s) === "Review");
  const deptBars = (dept ? [dept] : departments).map((d) => ({ name: d, value: +hrScore(months, d).avg.toFixed(1) })).map((d) => ({ ...d, color: d.value >= 95 ? COLORS.brand : d.value >= 90 ? "#3f7ab0" : "#9db8d2" }));
  return (
    <div className="rise">
      <Head title={dept ? `${dept} scorecard` : "People performance"} lede={dept ? `Employees of the ${dept} department. You see your own department only.` : "KRA / KPI achievement across all departments, from SAP and operational records."} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Average score" value={avg.toFixed(1)} unit="%" href="/hr" tone={avg >= 95 ? "ok" : "warn"} sub={`${months.length} month${months.length === 1 ? "" : "s"} in period`} />
        <Kpi label="Employees" value={list.length} href="/hr" sub={dept ?? `${departments.length} departments`} />
        <Kpi label="Review / At risk" value={atRisk.length} href="/hr" tone={atRisk.length ? "bad" : "ok"} sub="Below 90% achievement" />
        <Kpi label="Responsibilities to validate" value={list.length ? Math.max(1, Math.round(list.length * 0.18)) : 0} href="/hr/mapping" tone="warn" sub="Transaction mappings awaiting confirmation" />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title={dept ? "Score by KPI owner" : "Department score"} actions={<Link className="btn btn-sm" href="/hr">Scorecards</Link>}><HBars label="Score" data={dept ? scored.map((x) => ({ name: x.e.name, value: +x.s.toFixed(1), color: x.s >= 95 ? COLORS.brand : x.s >= 90 ? "#3f7ab0" : COLORS.bad })) : deptBars} fmt={(n) => `${n}%`} width={110} /></Panel>
        <Panel title="Lowest scores" sub="Open an employee to see KPI-level detail" flush>
          <table className="tbl"><thead><tr><th>Employee</th><th>Department</th><th className="r">Score</th><th>Status</th></tr></thead>
            <tbody>{scored.slice(0, 7).map(({ e, s }) => <tr key={e.id}><td className="font-medium"><Link className="hover:underline" href={`/hr?emp=${e.id}`}>{e.name}</Link><div className="text-[11.5px] font-normal text-[var(--ink-3)]">{e.role}</div></td><td>{e.dept}</td><td className="r num">{s.toFixed(1)}%</td><td><StatusBadge s={status(s)} /></td></tr>)}</tbody></table>
        </Panel>
      </div>
    </div>
  );
}

