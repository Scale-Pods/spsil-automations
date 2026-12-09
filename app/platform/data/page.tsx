"use client";
import { Select } from "@/components/fields";
import { useState } from "react";
import { Badge, Bar, Callout, PageHeader, Panel, Stat, StatusBadge } from "@/components/ui";
import { checklistSeed } from "@/lib/data";
import type { ChecklistItem } from "@/lib/types";

const statuses: ChecklistItem["status"][] = ["Not requested", "Requested", "Partially received", "Received", "Validated"];
const weight: Record<ChecklistItem["status"], number> = { "Not requested": 0, Requested: 0.1, "Partially received": 0.5, Received: 0.85, Validated: 1 };

export default function DataReadiness() {
  const [items, setItems] = useState(checklistSeed);
  const [nda, setNda] = useState(true);
  const pct = (items.reduce((a, i) => a + weight[i.status], 0) / items.length) * 100;
  const upd = (id: string, status: ChecklistItem["status"]) => setItems((x) => x.map((i) => (i.id === id ? { ...i, status } : i)));

  return (
    <div className="rise">
      <PageHeader eyebrow="Platform" title="Data required & client collaboration"
        lede="The accuracy of the planning system depends on accurate operational inputs. Track each required dataset from request to validation." />

      <div className="grid gap-3 md:grid-cols-3">
        <Stat label="Data readiness" value={pct.toFixed(0)} unit="%" sub={`${items.filter((i) => i.status === "Validated").length} validated · ${items.filter((i) => i.status === "Not requested").length} not yet requested`}><div className="mt-3"><Bar value={pct} /></div></Stat>
        <div className="rounded-[6px] border border-[var(--line)] bg-white p-4 md:col-span-2">
          <div className="flex items-center justify-between"><div className="text-[12px] font-medium text-[var(--ink-3)]">Mutual NDA</div>{nda ? <Badge tone="ok">Executed</Badge> : <Badge tone="warn">Pending</Badge>}</div>
          <p className="mt-2 text-[13.5px] font-semibold">Detailed production data will be requested only after commercial alignment and execution of the mutual NDA.</p>
          <label className="mt-3 flex items-center gap-2 text-[13px]"><input type="checkbox" className="accent-[var(--brand)]" checked={nda} onChange={(e) => setNda(e.target.checked)} /> Mark mutual NDA as executed (demo)</label>
        </div>
      </div>

      <Panel className="mt-4" title="Data checklist" sub={nda ? "NDA executed — datasets can now be requested." : "Requests are held until the mutual NDA is executed."} flush>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Data required</th><th>Purpose</th><th>SPSIL owner</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td className="font-medium">{i.data}</td><td className="text-[var(--ink-2)]">{i.purpose}</td><td className="text-[12.5px]">{i.owner}</td>
                  <td><StatusBadge s={i.status} /></td>
                  <td className="r"><Select className="field" value={i.status} disabled={!nda && i.status === "Not requested"} onChange={(e) => upd(i.id, e.target.value as ChecklistItem["status"])} aria-label={`Status for ${i.data}`}>{statuses.map((s) => <option key={s} disabled={!nda && s !== "Not requested"}>{s}</option>)}</Select></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Panel title="Responsibilities of SPSIL"><ul className="space-y-1.5 text-[13px] text-[var(--ink-2)]">{["Nominate business owner and department representatives", "Provide required sample data and process definitions", "Facilitate SAP consultant coordination", "Validate production and consumption rules", "Validate employee-to-transaction mapping", "Nominate technical and business decision-makers"].map((t) => <li key={t} className="flex gap-2"><span className="mt-[7px] h-[5px] w-[5px] shrink-0 bg-[var(--amber)]" />{t}</li>)}</ul></Panel>
        <Panel title="Responsibilities of ScalePods"><ul className="space-y-1.5 text-[13px] text-[var(--ink-2)]">{["Data and process assessment", "Integration architecture", "Planning calculation models", "Workflow development", "Dashboards and alerts", "Testing, training and deployment"].map((t) => <li key={t} className="flex gap-2"><span className="mt-[7px] h-[5px] w-[5px] shrink-0 bg-[var(--brand)]" />{t}</li>)}</ul></Panel>
      </div>
      <div className="mt-4"><Callout>Detailed production data will be requested only after commercial alignment and execution of the mutual NDA.</Callout></div>
    </div>
  );
}
