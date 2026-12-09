import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Globe, Mail } from "lucide-react";
import { Badge, Bullets, Callout, PageHeader, Panel } from "@/components/ui";

const opportunities = [
  "Production plans need to reflect monthly sales commitments.",
  "Raw-material requirements need to be calculated from planned output.",
  "Production gaps against planned output should be visible.",
  "Furnace, boiler and power requirements need better planning.",
  "Procurement teams need advance alerts instead of manual spreadsheets and follow-ups.",
  "Management needs clear visibility into production and procurement performance.",
  "Employee performance should be measured through actual business output instead of self-reported activity.",
];
const states = [
  ["Data distributed across SAP reports and operational records", "Centralised data layer"],
  ["Manual planning through Excel", "Automated production calculations"],
  ["Department-wise coordination", "Production planning and exception alerts"],
  ["Separate follow-ups for procurement and production", "Procurement recommendations"],
  ["Limited employee-to-transaction attribution", "Role-based dashboards and employee performance scorecards based on operational data"],
];
const m1: [string, string][] = [["Sales Planning", "/ppc/planning"], ["Production Planning", "/ppc/planning"], ["Raw-Material Requirement Planning", "/ppc/materials"], ["Capacity and Utility Planning", "/ppc/capacity"], ["Procurement Alerts", "/ppc/materials"], ["Production Monitoring", "/dashboard"], ["Plan-versus-Actual Dashboard", "/ppc/planning"]];
const m2: [string, string][] = [["Employee and Department Master", "/hr/mapping"], ["KRA and KPI Definition", "/hr/kra-kpi"], ["SAP Transaction Data", "/hr/mapping"], ["Employee Responsibility Mapping", "/hr/mapping"], ["Achievement Calculation", "/hr"], ["Performance Scorecards", "/hr"], ["Management Review", "/hr"]];

export default function Proposal() {
  return (
    <div className="rise">
      <div className="overflow-hidden rounded-[6px] border border-[var(--line)] bg-white md:grid md:grid-cols-[1fr_1.1fr]">
        <div className="relative min-h-[240px]"><Image src="/hero-furnace.jpg" alt="Molten steel emerging from a rolling stand inside a steel plant" fill priority sizes="(min-width:768px) 40vw, 100vw" className="object-cover" /></div>
        <div className="p-6 lg:p-8">
          <Badge tone="amber" wrap>Proposal · Prepared by ScalePods</Badge>
          <h1 className="mt-3 text-[28px] font-semibold leading-[1.15] tracking-[-0.02em]">PPC-Led Business Planning &amp; Performance Management</h1>
          <p className="mt-3 text-[14.5px] text-[var(--ink-2)]">Connecting Sales Targets, Production Planning, Raw-Material Procurement and Employee Performance.</p>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--line)] pt-4 text-[13px]">
            <div><dt className="text-[var(--ink-3)]">Prepared for</dt><dd className="font-semibold">Shreeyam Power &amp; Steel Industries Limited (SPSIL)</dd></div>
            <div><dt className="text-[var(--ink-3)]">Prepared by</dt><dd className="font-semibold">ScalePods</dd></div>
          </dl>
          <p className="mt-5 border-l-[3px] border-[var(--brand)] pl-3 text-[13.5px] text-[var(--ink-2)]">Building intelligent workflows. Enabling operational excellence.</p>
        </div>
      </div>

      <div className="mt-6"><PageHeader eyebrow="Executive summary" title="From operational visibility to intelligent production planning and performance management."
        lede="Following the recent business discussion, SPSIL's priority is a connected planning and performance system that reduces dependence on manually maintained Excel sheets and individual coordination." /></div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[6px] bg-[#1f3864] p-5 text-white">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-white/60">Primary solution 1</div>
          <h2 className="mb-3 mt-1 text-[17px] font-semibold">1. PPC Operational Control Tower</h2>
          <ul className="space-y-1.5 text-[13.5px] text-white/90">{["Convert monthly sales targets into production plans", "Calculate daily and weekly material requirements", "Monitor production against planned targets", "Recommend furnace, boiler and capacity-utilisation scenarios", "Generate procurement alerts", "Track production gaps and operational exceptions", "Consolidate plan versus actual visibility"].map((t) => <li key={t} className="flex gap-2"><span className="mt-[8px] h-[5px] w-[5px] shrink-0 bg-[var(--amber)]" />{t}</li>)}</ul>
          <Link href="/ppc/planning" className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--amber)] hover:underline">Open module <ArrowUpRight size={14} /></Link>
        </div>
        <div className="rounded-[6px] bg-[#1f3864] p-5 text-white">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-white/60">Primary solution 2</div>
          <h2 className="mb-3 mt-1 text-[17px] font-semibold">2. HR Performance Management</h2>
          <ul className="space-y-1.5 text-[13.5px] text-white/90">{["KRA and KPI configuration", "Employee-wise performance tracking", "Department-level scorecards", "Automated extraction of actual performance from SAP", "Employee-to-transaction responsibility mapping", "Management performance dashboards"].map((t) => <li key={t} className="flex gap-2"><span className="mt-[8px] h-[5px] w-[5px] shrink-0 bg-[var(--amber)]" />{t}</li>)}</ul>
          <Link href="/hr" className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--amber)] hover:underline">Open module <ArrowUpRight size={14} /></Link>
        </div>
      </div>
      <div className="mt-3"><Callout>Modules can be implemented independently or progressively. All commercial and financial decisions remain with authorised SPSIL staff.</Callout></div>

      <div className="mt-8"><PageHeader eyebrow="Understanding SPSIL's updated requirements" title="The business requirement is production intelligence, not just operational reporting."
        lede={<>SPSIL is an integrated steel manufacturer producing <strong>Sponge Iron, Steel Billets, TMT Bars and Binding Wire</strong>, supported by a <strong>60 MW captive power plant</strong>.</>} /></div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Process-improvement opportunities identified during discovery"><ol className="space-y-2.5 text-[13.5px] text-[var(--ink-2)]">{opportunities.map((t, i) => <li key={t} className="flex gap-3"><span className="num w-5 shrink-0 text-[var(--brand)]">{i + 1}.</span>{t}</li>)}</ol></Panel>
        <Panel title="Current state → proposed state" flush>
          <table className="tbl"><thead><tr><th>Current state</th><th>Proposed state</th></tr></thead><tbody>{states.map(([a, b]) => <tr key={a}><td className="text-[var(--ink-2)]">{a}</td><td className="font-medium">{b}</td></tr>)}</tbody></table>
        </Panel>
      </div>
      <div className="mt-3"><Callout>ScalePods complements SAP and existing systems. It is not an ERP replacement or a plant-control system.</Callout></div>

      <div className="mt-8"><PageHeader eyebrow="Proposed solution architecture" title="Two interconnected systems supporting one operational environment." /></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Module 1 — PPC Control Tower"><div className="grid grid-cols-2 gap-2">{m1.map(([t, h]) => <Link key={t} href={h} className="rounded-[4px] border border-[#cfd9e6] bg-[var(--brand-wash)] px-3 py-2.5 text-[13px] font-medium hover:border-[var(--brand)]">{t}</Link>)}</div></Panel>
        <Panel title="Module 2 — HR Performance Management"><div className="grid grid-cols-2 gap-2">{m2.map(([t, h]) => <Link key={t} href={h} className="rounded-[4px] border border-[#cfd9e6] bg-[var(--brand-wash)] px-3 py-2.5 text-[13px] font-medium hover:border-[var(--brand)]">{t}</Link>)}</div></Panel>
      </div>
      <Panel className="mt-4" title="Common data and integration layer" sub="Both modules share the integration and data layer wherever feasible; all sources are subject to technical assessment.">
        <div className="flex flex-wrap gap-1.5">{["SAP", "Historical production records", "Sales targets and orders", "Inventory records", "Procurement records", "Power and consumption data", "Keka employee master (subject to integration availability)", "Weighbridge and dispatch records"].map((s) => <Badge key={s} tone="brand" dot={false} wrap>{s}</Badge>)}</div>
        <p className="mt-3 text-[12.5px] italic text-[var(--ink-2)]">Future modules on the same layer: Audit Checker, CRR.</p>
      </Panel>

      <Panel className="mt-4" title="Scope boundaries"><Bullets cols items={["Decision-support only — SPSIL staff approve purchases, plans and ratings", "No PLC/SCADA or plant machinery control", "Read-only SAP integration initially; no unnecessary change to the SAP core", "HR module excludes recruitment and payroll; Keka recruitment automation excluded", "AI never determines or communicates binding steel prices", "No predetermined savings, energy reductions or production improvements are promised"]} /></Panel>

      <Panel className="mt-4" title="ScalePods" sub="Building AI-powered workflows for businesses that want to operate smarter and scale efficiently.">
        <div className="grid gap-3 md:grid-cols-2">
          {[["Raunak Kumar", "raunak@scalepods.co", "Co-Founder, CTO & CPO"], ["Adnan Shaikh", "adnan@scalepods.co", "Co-Founder & CEO"]].map(([n, e, r]) => (
            <div key={n} className="rounded-[4px] border border-[#cfd2ec] bg-[#e7e9f7] p-4"><div className="text-[15px] font-semibold">{n}</div><div className="mt-0.5 text-[13px] text-[var(--ink-2)]"><a className="inline-flex items-center gap-1 font-medium text-[var(--brand)] underline" href={`mailto:${e}`}><Mail size={12} />{e}</a> | {r}</div></div>
          ))}
        </div>
        <div className="mt-3"><a className="btn btn-primary" href="https://www.scalepods.co" target="_blank" rel="noreferrer"><Globe size={14} /> www.scalepods.co</a></div>
      </Panel>
    </div>
  );
}
