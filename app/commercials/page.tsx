"use client";
import { useState } from "react";
import { Badge, Callout, PageHeader, Panel } from "@/components/ui";
import { fmtINR } from "@/lib/format";

const ppc: [string, number][] = [
  ["Process discovery and PPC blueprint", 40000], ["SAP integration and central data foundation", 75000], ["Sales-target-to-production planning engine", 85000],
  ["Raw-material planning and procurement alerts", 55000], ["Furnace, boiler, power and capacity recommendations", 50000],
  ["Dashboards, production monitoring and exception alerts", 42000], ["UAT, deployment, training and hypercare", 40000],
];
const hr: [string, number][] = [
  ["KRA/KPI framework and role mapping", 35000], ["Employee responsibility attribution layer", 45000], ["SAP transaction and performance data integration", 60000],
  ["Keka employee master integration", 30000], ["Performance scorecards and management dashboards", 50000], ["Validation, UAT, training and go-live", 37000],
];
const opex: [string, string, number, number][] = [
  ["Cloud hosting and compute (if not on retainers)", "₹3,500–5,000", 3500, 5000], ["Database, storage and backups", "₹2,000–3,000", 2000, 3000],
  ["AI/model and data processing", "₹3,000–5,000", 3000, 5000], ["Monitoring and utilities", "₹500–1,000", 500, 1000], ["Email and integration services", "₹2,000–3,000", 2000, 3000],
];
const support = [
  { id: "ppc", name: "Pay Per Change", price: "₹2,199/change", detail: "Billed per change request", monthly: 0 },
  { id: "basic", name: "Basic Support", price: "₹7,580/month + GST", detail: "Routine technical support; bug fixes and troubleshooting; up to 2 minor configuration changes per month", monthly: 7580 },
  { id: "managed", name: "Managed Support", price: "₹16,880/month + GST", detail: "Basic coverage plus regular workflow monitoring, ongoing optimisation, and up to 5 minor enhancements/workflow modifications", monthly: 16880 },
  { id: "amc", name: "Optional AMC", price: "₹73,758/year + GST (approx. ₹6,147/month equivalent)", detail: "Routine maintenance and platform health checks for the commissioned PPC and HR modules; preferential price", monthly: 6147 },
];
const sum = (x: [string, number][]) => x.reduce((a, r) => a + r[1], 0);
const GST = 0.18;

export default function Commercials() {
  const [audit, setAudit] = useState(false);
  const [crr, setCrr] = useState(false);
  const [plan, setPlan] = useState("amc");
  const [gst, setGst] = useState(true);

  const ppcT = sum(ppc), hrT = sum(hr), core = ppcT + hrT;
  const fullSuite = audit && crr;
  const subtotal = core + (audit ? 135000 : 0) + (crr ? 155000 : 0);
  const discount = fullSuite ? Math.round(subtotal * 0.05) : 0;
  const total = subtotal - discount;
  const gstAmt = gst ? Math.round(total * GST) : 0;
  const lo = opex.reduce((a, r) => a + r[2], 0), hi = opex.reduce((a, r) => a + r[3], 0);

  return (
    <div className="rise">
      <PageHeader eyebrow="Proposal" title="Commercial proposal & price breakdown"
        lede="Core implementation investment for the PPC and HR engagement, optional future modules, indicative running costs and support options. All prices are exclusive of GST." />

      <div className="grid gap-4 xl:grid-cols-2">
        {[{ t: "A. PPC – Production Planning & Control Tower", r: ppc, total: ppcT, lbl: "Total PPC investment" }, { t: "B. HR – KRA & KPI Performance Management", r: hr, total: hrT, lbl: "Total HR investment" }].map((b) => (
          <Panel key={b.t} title={b.t} flush>
            <table className="tbl"><thead><tr><th className="!bg-[#4a52b5] !text-white">Component</th><th className="r !bg-[#4a52b5] !text-white">Investment</th></tr></thead>
              <tbody>{b.r.map(([n, v]) => <tr key={n}><td>{n}</td><td className="r num">{fmtINR(v)}</td></tr>)}
                <tr className="font-semibold"><td>{b.lbl}</td><td className="r num">{fmtINR(b.total)}</td></tr></tbody></table>
            {b.t.startsWith("A") ? <p className="px-4 py-2 text-[11.5px] text-[var(--ink-3)]">This is a commercial breakdown of the agreed PPC work packages, not a menu of independently removable components; any major scope changes will be separately evaluated.</p> : <p className="px-4 py-2 text-[11.5px] text-[var(--ink-3)]">Keka integration subject to API availability and permissions.</p>}
          </Panel>
        ))}
      </div>

      <div className="mt-4 rounded-[6px] border border-[#cfd2ec] bg-[#e7e9f7] p-5">
        <h2 className="text-[17px] font-semibold">Total core engagement</h2>
        <p className="num mt-2 text-[15px] font-semibold">PPC {fmtINR(ppcT)} + HR {fmtINR(hrT)} = {fmtINR(core)} + GST</p>
        <p className="mt-1 text-[13.5px] text-[var(--ink-2)]">Payment terms: 50% at project initiation <strong className="num">{fmtINR(core / 2)}</strong>; 50% after UAT approval and before production go-live <strong className="num">{fmtINR(core / 2)}</strong>. GST additional.</p>
      </div>

      <Panel className="mt-4" title="C. Optional future modules" flush>
        <table className="tbl"><thead><tr><th className="!bg-[#4a52b5] !text-white">Module</th><th className="r !bg-[#4a52b5] !text-white">Investment</th></tr></thead>
          <tbody>
            <tr><td>Audit Checker</td><td className="r num">{fmtINR(135000)}</td></tr><tr><td>CRR – Customer Reorder &amp; Retention</td><td className="r num">{fmtINR(155000)}</td></tr>
            <tr><td>Complete four-module value</td><td className="r num">{fmtINR(core + 135000 + 155000)}</td></tr><tr><td>5% full-suite discount</td><td className="r num">−{fmtINR(Math.round((core + 290000) * 0.05))}</td></tr>
            <tr className="font-semibold"><td>Complete suite investment</td><td className="r num">{fmtINR(core + 290000 - Math.round((core + 290000) * 0.05))} + GST</td></tr>
          </tbody></table>
        <p className="px-4 py-2 text-[12px] text-[var(--ink-3)]">The 5% discount applies only when all four solutions are commissioned together. It is not applied to the PPC + HR core engagement alone and is not shown against individual modules. All prices exclusive of GST.</p>
      </Panel>

      <Panel className="mt-4" title="Investment configurator" sub="Choose which optional modules to commission — the discount applies only to the complete suite.">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-3 text-[13.5px]">
            <label className="flex items-center gap-2 opacity-100"><input type="checkbox" checked disabled className="accent-[var(--brand)]" /> PPC + HR core engagement <span className="num ml-auto font-semibold">{fmtINR(core)}</span></label>
            <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={audit} onChange={(e) => setAudit(e.target.checked)} className="accent-[var(--brand)]" /> Audit Checker <span className="num ml-auto font-semibold">{fmtINR(135000)}</span></label>
            <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={crr} onChange={(e) => setCrr(e.target.checked)} className="accent-[var(--brand)]" /> CRR – Customer Reorder &amp; Retention <span className="num ml-auto font-semibold">{fmtINR(155000)}</span></label>
            <label className="flex cursor-pointer items-center gap-2 border-t border-[var(--line-soft)] pt-3 text-[12.5px] text-[var(--ink-2)]"><input type="checkbox" checked={gst} onChange={(e) => setGst(e.target.checked)} className="accent-[var(--brand)]" /> Show indicative GST at 18%</label>
          </div>
          <dl className="space-y-1.5 rounded-[4px] bg-[var(--brand-wash)] p-4 text-[13.5px]">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="num">{fmtINR(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Full-suite discount (5%)</dt><dd className="num">{discount ? `−${fmtINR(discount)}` : "Not applicable"}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Investment (ex-GST)</dt><dd className="num">{fmtINR(total)}</dd></div>
            {gst && <div className="flex justify-between text-[var(--ink-2)]"><dt>GST @18% (indicative)</dt><dd className="num">{fmtINR(gstAmt)}</dd></div>}
            {gst && <div className="flex justify-between border-t border-[var(--line)] pt-1.5 text-[15px] font-semibold"><dt>Total payable</dt><dd className="num">{fmtINR(total + gstAmt)}</dd></div>}
            {!fullSuite && (audit || crr) && <p className="pt-1 text-[11.5px] text-[var(--ink-3)]">Add the {audit ? "CRR" : "Audit Checker"} module to unlock the 5% full-suite discount.</p>}
          </dl>
        </div>
      </Panel>

      <h2 className="mb-2 mt-8 text-[18px] font-semibold tracking-tight">Monthly operational expenditure, support &amp; AMC</h2>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Estimated monthly operating expenditure" flush>
          <table className="tbl"><thead><tr><th className="!bg-[#4a52b5] !text-white">Cost component</th><th className="r !bg-[#4a52b5] !text-white">Monthly estimate</th></tr></thead>
            <tbody>{opex.map(([n, v]) => <tr key={n}><td>{n}</td><td className="r num">{v}</td></tr>)}<tr className="font-semibold"><td>Estimated total</td><td className="r num">₹{lo.toLocaleString("en-IN")}–{hi.toLocaleString("en-IN")}</td></tr></tbody></table>
          <div className="space-y-1.5 px-4 py-3 text-[11.5px] text-[var(--ink-3)]"><p>An indicative higher-usage budget may extend towards ₹20,000/month. Costs depend on usage, cloud provider, document volumes, AI processing and retention requirements.</p><p>WhatsApp, voice, SMS and additional third-party charges are variable and billed separately at actual rates.</p><p>Infrastructure costs are separate from ScalePods support fees and from the one-time implementation investment.</p></div>
        </Panel>
        <Panel title="ScalePods ongoing support" sub="AMC and monthly retainers are alternative arrangements, not cumulative." flush>
          <ul className="divide-y divide-[var(--line-soft)]">
            {support.map((s) => (
              <li key={s.id}><label className={`flex cursor-pointer gap-3 px-4 py-3 ${plan === s.id ? "bg-[var(--brand-wash)]" : ""}`}>
                <input type="radio" name="plan" className="mt-1 accent-[var(--brand)]" checked={plan === s.id} onChange={() => setPlan(s.id)} />
                <span><span className="flex flex-wrap items-baseline gap-x-3"><strong className="text-[13.5px]">{s.name}</strong><span className="num text-[13px]">{s.price}</span></span><span className="mt-0.5 block text-[12px] text-[var(--ink-2)]">{s.detail}</span></span>
              </label></li>
            ))}
          </ul>
          <div className="border-t border-[var(--line)] px-4 py-3 text-[12.5px]">Selected: <strong>{support.find((s) => s.id === plan)!.name}</strong> {plan !== "ppc" && <Badge tone="brand">≈ ₹{support.find((s) => s.id === plan)!.monthly.toLocaleString("en-IN")}/month ex-GST</Badge>}</div>
        </Panel>
      </div>
      <div className="mt-4"><Callout>Commercial conditions: 21-day post-go-live hypercare included. AMC and monthly retainers are alternative arrangements, not cumulative. Major new functionality and scope expansions are separately quoted. Third-party costs are excluded from retainers and AMC. Support and AMC start after hypercare.</Callout></div>
    </div>
  );
}
