"use client";
import { Select } from "@/components/fields";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Badge, Chevrons, Explainer, Field, Modal, PageHeader, Panel, Tabs } from "@/components/ui";
import { kpisSeed, kraDefinitions } from "@/lib/data";
import { useStore } from "@/lib/store";
import type { Kpi } from "@/lib/types";

type Tab = "Production" | "Procurement" | "Sales" | "Other functions";
const sources: Kpi["source"][] = ["SAP", "PPC engine", "Weighbridge", "Keka", "Manual"];

export default function KraKpi() {
  const { can } = useStore();
  const edit = can("edit-kpi");
  const [kpis, setKpis] = useState<Kpi[]>(kpisSeed);
  const [tab, setTab] = useState<Tab>("Production");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Partial<Kpi>>({ frequency: "Monthly", source: "SAP", weight: 10, status: "Draft" });
  const rows = kpis.filter((k) => k.dept === tab);
  const wsum = rows.reduce((a, k) => a + k.weight, 0);
  const upd = (id: string, patch: Partial<Kpi>) => setKpis((x) => x.map((k) => (k.id === id ? { ...k, ...patch } : k)));
  const agreed = kpis.filter((k) => k.status === "Agreed").length;
  const active = agreed === kpis.length ? 4 : agreed > 0 ? 1 : 0;

  const add = () => {
    if (!draft.name?.trim()) return;
    setKpis((x) => [...x, { id: `K${String(x.length + 1).padStart(2, "0")}`, dept: tab === "Other functions" ? (draft.dept ?? "Stores") : tab, name: draft.name!, definition: draft.definition ?? "To be defined with department head", unit: draft.unit ?? "%", target: draft.target ?? "To be agreed", weight: draft.weight ?? 10, frequency: draft.frequency ?? "Monthly", source: draft.source ?? "SAP", status: "Draft" }]);
    setAdding(false); setDraft({ frequency: "Monthly", source: "SAP", weight: 10, status: "Draft" });
  };

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "Production", label: "Production", count: kpis.filter((k) => k.dept === "Production").length },
    { id: "Procurement", label: "Procurement", count: kpis.filter((k) => k.dept === "Procurement").length },
    { id: "Sales", label: "Sales", count: kpis.filter((k) => k.dept === "Sales").length },
    { id: "Other functions", label: "Other functions", count: kpis.filter((k) => !["Production", "Procurement", "Sales"].includes(k.dept)).length },
  ];
  const shown = tab === "Other functions" ? kpis.filter((k) => !["Production", "Procurement", "Sales"].includes(k.dept)) : rows;

  return (
    <div className="rise">
      <PageHeader eyebrow="People performance" title="KRA & KPI setup" lede="Define what each role is responsible for and how it is measured, agreed with department heads." />

      <div className="grid gap-4 xl:grid-cols-[1fr_2.2fr]">
        <Panel title="KRA — Key Result Areas" sub="Responsibilities defined for each role or department" flush>
          <ul className="divide-y divide-[var(--line-soft)]">
            {kraDefinitions.map((k) => (
              <li key={k.kra} className="px-4 py-3">
                <div className="flex items-center justify-between"><span className="text-[13.5px] font-semibold">{k.kra}</span>{k.kpis != null ? <Badge tone="brand">{k.kpis} example KPIs</Badge> : <Badge tone="neutral">To be finalised</Badge>}</div>
                <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">{k.description}</p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="KPI — Key Performance Indicators (examples)" flush
          actions={<button className="btn btn-primary btn-sm" disabled={!edit} onClick={() => setAdding(true)} title={edit ? undefined : "Only HR, department heads and management can add KPIs"}><Plus size={13} /> Add KPI</button>}>
          <div className="px-4 pt-2"><Tabs tabs={tabs} value={tab} onChange={setTab} /></div>
          {tab === "Other functions" && shown.length === 0 && (
            <div className="px-4 py-6 text-[13px] text-[var(--ink-2)]"><strong className="text-[var(--ink)]">Other functions:</strong> KPIs to be finalised with department heads during discovery. Use “Add KPI” to start a draft for Stores, Logistics or any other agreed role.</div>
          )}
          {shown.length > 0 && (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead><tr><th>KPI</th><th>Definition</th><th>Target</th><th className="r">Weight %</th><th>Frequency</th><th>Source</th><th>Status</th></tr></thead>
                <tbody>
                  {shown.map((k) => (
                    <tr key={k.id}>
                      <td className="font-medium">{k.name}{tab === "Other functions" && <div className="text-[11.5px] font-normal text-[var(--ink-3)]">{k.dept}</div>}</td>
                      <td className="max-w-[240px] text-[12.5px] text-[var(--ink-2)]">{k.definition}</td>
                      <td><input className="field num w-[118px]" value={k.target} disabled={!edit} onChange={(e) => upd(k.id, { target: e.target.value })} aria-label={`${k.name} target`} /></td>
                      <td className="r"><input type="number" min={0} max={100} className="field num w-[64px] text-right" value={k.weight} disabled={!edit} onChange={(e) => upd(k.id, { weight: Number(e.target.value) })} aria-label={`${k.name} weight`} /></td>
                      <td><Select className="field" value={k.frequency} disabled={!edit} onChange={(e) => upd(k.id, { frequency: e.target.value as Kpi["frequency"] })}><option>Daily</option><option>Weekly</option><option>Monthly</option></Select></td>
                      <td><Select className="field" value={k.source} disabled={!edit} onChange={(e) => upd(k.id, { source: e.target.value as Kpi["source"] })}>{sources.map((s) => <option key={s}>{s}</option>)}</Select></td>
                      <td><Select className="field" value={k.status} disabled={!edit} onChange={(e) => upd(k.id, { status: e.target.value as Kpi["status"] })}><option>Proposed</option><option>Draft</option><option>Agreed</option></Select></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {tab !== "Other functions" && (
            <div className="flex items-center justify-between border-t border-[var(--line-soft)] px-4 py-2.5 text-[12.5px]">
              <span className="text-[var(--ink-2)]">Weightage total for {tab}</span>
              <span className="flex items-center gap-2"><span className="num font-semibold">{wsum}%</span>{wsum === 100 ? <Badge tone="ok">Balanced</Badge> : <Badge tone="warn">Should total 100%</Badge>}</span>
            </div>
          )}
        </Panel>
      </div>

      <div className="mt-4"><Explainer title="How KRAs become scorecards and what this module covers">
        <Chevrons steps={["KRA defined", "KPI and target set", "SAP data collected", "Actual achievement calculated", "Scorecard updated"]} active={active} />
        <p className="mt-3 text-[12.5px] text-[var(--ink-2)]">{agreed} of {kpis.length} KPIs agreed with department heads. Exact KPIs, definitions, weightages and frequency are agreed with SPSIL. PPC dashboards track plant KPIs; HR performance tracks employee-level achievement. This module covers performance management only, not recruitment or payroll.</p>
      </Explainer></div>

      <Modal open={adding} onClose={() => setAdding(false)} title={`Add KPI — ${tab}`}>
        <div className="grid grid-cols-2 gap-3">
          {tab === "Other functions" && <Field label="Department"><Select className="field w-full" value={draft.dept ?? "Stores"} onChange={(e) => setDraft({ ...draft, dept: e.target.value })}><option>Stores</option><option>Logistics</option><option>Other</option></Select></Field>}
          <div className="col-span-2"><Field label="KPI name"><input className="field w-full" value={draft.name ?? ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus /></Field></div>
          <div className="col-span-2"><Field label="Definition"><textarea className="field w-full" rows={2} value={draft.definition ?? ""} onChange={(e) => setDraft({ ...draft, definition: e.target.value })} /></Field></div>
          <Field label="Target"><input className="field w-full" value={draft.target ?? ""} onChange={(e) => setDraft({ ...draft, target: e.target.value })} /></Field>
          <Field label="Weight %"><input type="number" className="field num w-full" value={draft.weight} onChange={(e) => setDraft({ ...draft, weight: Number(e.target.value) })} /></Field>
          <Field label="Frequency"><Select className="w-full" value={draft.frequency ?? "Monthly"} onChange={(e) => setDraft({ ...draft, frequency: e.target.value as Kpi["frequency"] })}><option>Daily</option><option>Weekly</option><option>Monthly</option></Select></Field>
          <Field label="Source"><Select className="w-full" value={draft.source ?? "SAP"} onChange={(e) => setDraft({ ...draft, source: e.target.value as Kpi["source"] })}>{sources.map((s) => <option key={s}>{s}</option>)}</Select></Field>
        </div>
        <div className="mt-4 flex justify-end gap-2"><button className="btn" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary" onClick={add} disabled={!draft.name?.trim()}>Add as draft</button></div>
      </Modal>
    </div>
  );
}
