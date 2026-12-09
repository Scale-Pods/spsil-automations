"use client";
import { Select } from "@/components/fields";
import { useState } from "react";
import { Check } from "lucide-react";
import { Badge, Bar, Bullets, Callout, Chevrons, Explainer, PageHeader, Panel, Stat } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { employees, mappingSeed, sapTxnsSeed } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function Mapping() {
  const { can } = useStore();
  const { user } = useAuth();
  const dept = user?.role === "depthead" ? user.dept : undefined;
  const [rules, setRules] = useState(() => mappingSeed.filter((r) => !dept || employees.find((e) => e.id === r.employeeId)?.dept === dept));
  const [txns, setTxns] = useState(() => sapTxnsSeed.filter((t) => !dept || t.dept === dept));
  const canValidate = can("validate-mapping");
  const attributed = txns.filter((t) => t.employeeId).length;
  const validated = rules.filter((r) => r.validated).length;
  const unmapped = txns.filter((t) => !t.employeeId);
  const nameOf = (id?: string) => employees.find((e) => e.id === id)?.name;

  return (
    <div className="rise">
      <PageHeader eyebrow="People performance" title="Responsibility mapping" lede={dept ? `${dept} department: SAP transactions and the people responsible for them.` : "Link SAP transactions to the person responsible, so performance can be reported per employee."} />

      <Explainer title="How a transaction is attributed to an employee"><Chevrons steps={["Employee ID", "Department", "Assigned role", "Relevant transaction types", "Responsible process or activity", "Defined performance metrics"]} active={5} /><p className="mt-3 text-[12.5px] text-[var(--ink-2)]">The initial mapping is validated by SPSIL department heads; once configured, available source-system transactions update the scorecards automatically.</p></Explainer>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="SAP transactions attributed" value={((attributed / txns.length) * 100).toFixed(0)} unit="%" sub={`${attributed} of ${txns.length} sample records`}><div className="mt-3"><Bar value={(attributed / txns.length) * 100} /></div></Stat>
        <Stat label="Mappings validated by dept heads" value={`${validated}/${rules.length}`} tone={validated === rules.length ? "ok" : "warn"} sub="Initial mapping needs validation" />
        <Stat label="Unmapped transactions" value={unmapped.length} tone={unmapped.length ? "warn" : "ok"} sub="Assign below to include in scorecards" />
      </div>

      <Panel className="mt-4" title="Employee responsibility mapping" flush>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Employee ID</th><th>Employee</th><th>Department</th><th>Assigned role</th><th>Transaction types</th><th>Responsible process</th><th>Performance metrics</th><th>Validation</th></tr></thead>
            <tbody>
              {rules.map((r) => {
                const e = employees.find((x) => x.id === r.employeeId)!;
                return (
                  <tr key={r.employeeId}>
                    <td className="num">{e.id}</td><td className="font-medium">{e.name}</td><td>{e.dept}</td><td className="text-[12.5px]">{e.role}</td>
                    <td><div className="flex flex-wrap gap-1">{r.txnTypes.map((t) => <Badge key={t} tone="brand" dot={false}>{t}</Badge>)}</div></td>
                    <td className="max-w-[200px] text-[12.5px]">{r.process}</td>
                    <td className="text-[12.5px]">{r.metrics.join(" · ")}</td>
                    <td>{r.validated ? <Badge tone="ok">Validated</Badge> : <button className="btn btn-sm" disabled={!canValidate} onClick={() => setRules((x) => x.map((y) => (y.employeeId === r.employeeId ? { ...y, validated: true } : y)))} title={canValidate ? "Validate as department head" : "Department heads validate mappings"}><Check size={12} /> Validate</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Panel title="SAP transaction attribution" sub="Assign unmapped SAP records to the responsible employee" flush>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Type</th><th>Reference</th><th>Dept</th><th>Date</th><th>Responsible employee</th></tr></thead>
              <tbody>
                {txns.map((t) => (
                  <tr key={t.id}>
                    <td>{t.type}</td><td className="num font-medium">{t.ref}</td><td>{t.dept}</td><td className="num">{fmtDate(t.date)}</td>
                    <td>
                      <Select className="field w-[200px]" value={t.employeeId ?? ""} onChange={(e) => setTxns((x) => x.map((y) => (y.id === t.id ? { ...y, employeeId: e.target.value || undefined } : y)))} aria-label={`Responsible employee for ${t.ref}`}>
                        <option value="">— Unmapped —</option>
                        {employees.filter((e) => e.dept === t.dept).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                        {t.employeeId && !employees.some((e) => e.id === t.employeeId && e.dept === t.dept) && <option value={t.employeeId}>{nameOf(t.employeeId)}</option>}
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel title="Data sources"><Bullets items={["SAP transactions and operational records", "Department and employee master", "Employee IDs", "Organisational hierarchy", "Keka employee master and relevant HR information, subject to API availability"]} /></Panel>
          <Panel title="Management dashboard views"><Bullets items={["Department-wise performance", "Employee scorecards", "Target versus actual", "Procurement delivery performance", "Production performance", "Performance trends", "Review and exception queues"]} /></Panel>
        </div>
      </div>
      <div className="mt-4"><Callout>The platform provides measurable performance information and review support. Performance decisions, ratings and employee actions remain with SPSIL&apos;s authorised management.</Callout></div>
    </div>
  );
}
