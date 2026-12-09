"use client";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Badge, Bullets, Callout, PageHeader, Panel, Sample } from "@/components/ui";
import { connectorsSeed } from "@/lib/data";
import { fmtInt } from "@/lib/format";
import type { Connector } from "@/lib/types";

const Node = ({ t, d, cls }: { t: string; d: string; cls: string }) => (
  <div className={`rounded-[8px] border border-[#b7bde3] bg-[#e7e9f7] px-3 py-3.5 text-center ${cls}`}><div className="text-[13.5px] font-semibold leading-tight">{t}</div><div className="mt-0.5 text-[11.5px] leading-snug text-[var(--ink-2)]">{d}</div></div>
);

export default function Integrations() {
  const [cons, setCons] = useState<Connector[]>(connectorsSeed);
  const [busy, setBusy] = useState<string | null>(null);
  const sync = (id: string) => {
    setBusy(id);
    setTimeout(() => {
      setCons((c) => c.map((x) => (x.id === id ? { ...x, status: "Sample feed", records: x.records + 1200 + id.length * 311, lastSync: "09 Dec, 06:00" } : x)));
      setBusy(null);
    }, 900);
  };

  return (
    <div className="rise">
      <PageHeader eyebrow="Platform" title="Technology, SAP, Keka & security architecture"
        lede="An integration-first approach that complements the current technology stack. ScalePods complements SAP and existing systems — it is not an ERP replacement or a plant-control system." />

      <Panel title="ScalePods integration architecture">
        <div className="md:hidden">
          <div className="mx-auto mb-3 flex h-[120px] w-[120px] items-center justify-center rounded-full bg-[#4a52b5] p-3 text-center text-[13px] font-semibold leading-tight text-white">ScalePods Integration Architecture</div>
          <div className="grid grid-cols-2 gap-2">
            <Node t="PPC & HR AI Engines" d="Performance analysis and predictions" cls="" />
            <Node t="SAP" d="Production, orders, inventory" cls="" />
            <Node t="ScalePods Data Layer" d="Integration and normalization" cls="" />
            <Node t="Keka" d="HR records and performance data" cls="" />
            <Node t="Email & Messaging" d="Approved communications feed" cls="" />
            <Node t="Weighbridge & Barcode" d="Vehicle and weight records" cls="" />
          </div>
        </div>
        <div className="mx-auto hidden max-w-[820px] grid-cols-4 items-center gap-3 md:grid">
          <Node t="PPC & HR AI Engines" d="Performance analysis and predictions" cls="col-start-2" />
          <Node t="SAP" d="Production, orders, inventory" cls="col-start-3" />
          <Node t="ScalePods Data Layer" d="Integration and normalization" cls="col-start-1 row-start-2" />
          <div className="col-span-2 col-start-2 row-start-2 mx-auto flex h-[132px] w-[132px] items-center justify-center rounded-full bg-[#4a52b5] p-4 text-center text-[13.5px] font-semibold leading-tight text-white ring-[6px] ring-white">ScalePods Integration Architecture</div>
          <Node t="Keka" d="HR records and performance data" cls="col-start-4 row-start-2" />
          <Node t="Email & Messaging" d="Approved communications feed" cls="col-start-2 row-start-3" />
          <Node t="Weighbridge & Barcode" d="Vehicle and weight records" cls="col-start-3 row-start-3" />
        </div>
      </Panel>

      <Panel className="mt-4" title="Connector status" tag={<Sample>Simulated</Sample>} sub="Direct real-time SAP integration is not guaranteed until technical feasibility is confirmed. Run a sample sync to preview the pipeline." flush>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Source</th><th>Data feed</th><th>Mode</th><th>Refresh</th><th className="r">Records (sample)</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {cons.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium">{c.name}</td><td className="max-w-[240px] text-[12.5px] text-[var(--ink-2)]">{c.feeds}</td><td className="max-w-[200px] text-[12.5px]">{c.mode}</td><td className="text-[12.5px]">{c.refresh}</td>
                  <td className="r num">{c.records ? fmtInt(c.records) : "—"}{c.lastSync && <div className="text-[11px] text-[var(--ink-3)]">{c.lastSync}</div>}</td>
                  <td><Badge tone={c.status === "Assessment pending" ? "neutral" : "ok"}>{c.status}</Badge></td>
                  <td className="r"><button className="btn btn-sm" disabled={busy === c.id} onClick={() => sync(c.id)}><RefreshCw size={12} className={busy === c.id ? "animate-spin" : ""} /> Run sample sync</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Panel title="SAP data"><Bullets items={["Historical production data", "Sales targets and orders", "Raw-material consumption", "Inventory", "Procurement transactions", "Power and scrap data where available"]} /></Panel>
        <Panel title="Integration principles"><Bullets items={["No unnecessary modification of the SAP core", "Read-only integration initially", "APIs, standard reports or structured extracts, subject to availability", "Controlled data refresh frequency after assessment", "Human approval for sensitive actions", "Role-based access, scoped credentials and audit history"]} /></Panel>
        <Panel title="Keka"><Bullets items={["Employee master", "Department and role information", "Relevant employee records, subject to API permissions", "Read access as initial assumption; write access requires confirmation"]} /></Panel>
        <Panel title="Hosting options"><Bullets items={["SPSIL-controlled Azure or AWS environment", "Other client-approved cloud infrastructure", "Supabase only as an alternative, subject to security and architecture approval"]} /></Panel>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Panel title="Security and confidentiality"><Bullets items={["Mutual NDA before exchange of confidential operational data", "Encryption at rest and in transit, subject to selected deployment configuration", "Least-privilege and controlled data access", "No PLC/SCADA control and no plant machinery control is part of this scope"]} /></Panel>
        <Panel title="Common data and integration layer" sub="Shared by both modules wherever feasible; all sources subject to technical assessment">
          <div className="flex flex-wrap gap-1.5">{["SAP", "Historical production records", "Sales targets and orders", "Inventory records", "Procurement records", "Power and consumption data", "Keka employee master (subject to integration availability)", "Weighbridge and dispatch records"].map((s) => <Badge key={s} tone="brand" dot={false} wrap>{s}</Badge>)}</div>
          <p className="mt-3 text-[12.5px] italic text-[var(--ink-2)]">Future modules on the same layer: Audit Checker, CRR.</p>
        </Panel>
      </div>
      <div className="mt-4"><Callout>Direct real-time SAP integration is not guaranteed until technical feasibility is confirmed.</Callout></div>
    </div>
  );
}
