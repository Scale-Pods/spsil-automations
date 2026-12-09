"use client";
import { Select } from "@/components/fields";
import { useState } from "react";
import { ArrowRight, MessageSquare } from "lucide-react";
import { Badge, Explainer, Field, Modal, NumberedSteps, PageHeader, Panel, Stat, StatusBadge } from "@/components/ui";
import { WeighHistory } from "@/components/ppc/WeighHistory";
import { netOf, varianceOf, weighState } from "@/lib/calc";
import { useStore } from "@/lib/store";
import type { WeighRecord } from "@/lib/types";

const stepNames = ["Gate entry", "Barcode record", "Initial weight", "Loading / repeat", "Comparison", "Variance alert", "Clearance"];

export default function Weighbridge() {
  const { weigh, tolerance, setTolerance, advanceWeigh, clearWeigh, can } = useStore();
  const [dir, setDir] = useState<"All" | "Inbound" | "Outbound">("All");
  const [open, setOpen] = useState<WeighRecord | null>(null);
  const [note, setNote] = useState("");
  const canClear = can("clear-weighbridge");
  const rows = weigh.filter((w) => dir === "All" || w.direction === dir);
  const states = weigh.map((w) => weighState(w, tolerance));
  const count = (s: string) => states.filter((x) => x === s).length;

  return (
    <div className="rise">
      <PageHeader eyebrow="Plant & planning" title="Weighbridge" lede="Vehicles on site now, with variance alerts to clear, and the weighment history for the selected period." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Vehicles on site today" value={weigh.length} sub={`${weigh.filter((w) => w.direction === "Inbound").length} inbound · ${weigh.filter((w) => w.direction === "Outbound").length} outbound`} />
        <Stat label="Matched within tolerance" value={count("Matched")} tone="ok" sub={`Tolerance ±${tolerance}%`} />
        <Stat label="Variance alerts open" value={count("Variance alert")} tone={count("Variance alert") ? "bad" : "ok"} sub="Must be cleared before exit" />
        <Stat label="Cleared after review" value={count("Cleared")} tone="brand" sub="Human clearance recorded" />
      </div>

      <div className="mt-4"><Explainer title="How a vehicle moves through the weighbridge">
        <NumberedSteps cols={4} steps={[
          { t: "Vehicle enters the gate", d: "Vehicle enters the gate." },
          { t: "Barcode-linked dispatch record generated", d: "Generated and connected to SAP." },
          { t: "Initial weight recorded", d: "Initial vehicle weight is recorded." },
          { t: "Loading and repeated weight capture", d: "Loading and repeated weight capture take place." },
          { t: "Quantity comparison", d: "System compares expected and actual quantities." },
          { t: "Variance alert", d: "Any configured quantity or weight variance generates an alert." },
          { t: "Review and clearance", d: "Responsible personnel review and clear the exception before vehicle exit." },
        ]} />
      </Explainer></div>

      <Panel className="mt-4" title="Vehicles on site today" flush
        actions={<>
          <label className="flex items-center gap-1.5 text-[12px] text-[var(--ink-3)]">Variance tolerance ±
            <input type="number" step={0.1} min={0} className="field num w-[64px]" value={tolerance} onChange={(e) => setTolerance(Math.max(0, Number(e.target.value)))} aria-label="Variance tolerance percent" />%
          </label>
          <Select className="field" value={dir} onChange={(e) => setDir(e.target.value as typeof dir)} aria-label="Direction"><option>All</option><option>Inbound</option><option>Outbound</option></Select>
        </>}>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Record</th><th>Vehicle</th><th>Material · party</th><th>Barcode / SAP</th><th className="r">Expected</th><th className="r">Net</th><th className="r">Variance</th><th>Step</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const done = r.step >= 5, v = done ? varianceOf(r) : undefined, net = done ? netOf(r) : undefined, st = weighState(r, tolerance);
                return (
                  <tr key={r.id}>
                    <td className="num font-medium">{r.id}<div className="text-[11px] font-normal text-[var(--ink-3)]">{r.gateTime} · {r.direction}</div></td>
                    <td className="num whitespace-nowrap text-[12.5px]">{r.vehicle}</td>
                    <td>{r.material}<div className="text-[11.5px] text-[var(--ink-3)]">{r.party}</div></td>
                    <td className="num text-[12px]">{r.barcodeDoc}<div className="text-[var(--ink-3)]">{r.sapRef}</div></td>
                    <td className="r num">{r.expectedMt.toFixed(2)}</td>
                    <td className="r num">{net != null ? net.toFixed(2) : "—"}</td>
                    <td className={`r num font-semibold ${st === "Variance alert" ? "text-[var(--bad)]" : ""}`}>{v != null ? `${v > 0 ? "+" : ""}${v.toFixed(2)}%` : "—"}</td>
                    <td className="text-[12px]"><span className="num">{r.step}/7</span> <span className="text-[var(--ink-3)]">{stepNames[r.step - 1]}</span>{r.channel === "WhatsApp slip" && <span title="Supporting slip captured via WhatsApp" className="ml-1.5 inline-flex align-middle text-[var(--brand)]"><MessageSquare size={12} /></span>}</td>
                    <td><StatusBadge s={st} /></td>
                    <td className="r">
                      {r.step < 5 && <button className="btn btn-sm" onClick={() => advanceWeigh(r.id)}>Next step <ArrowRight size={12} /></button>}
                      {st === "Variance alert" && <button className="btn btn-primary btn-sm" disabled={!canClear} onClick={() => { setOpen(r); setNote(""); }}>Review</button>}
                      {st === "Cleared" && <span className="text-[11.5px] text-[var(--ink-3)]">{r.clearedBy}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <WeighHistory />

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `Clear variance — ${open.id}` : ""}>
        {open && (
          <div className="space-y-4">
            <dl className="grid grid-cols-3 gap-3 text-[13px]">
              <div><dt className="text-[11.5px] text-[var(--ink-3)]">Expected</dt><dd className="num text-[16px] font-semibold">{open.expectedMt.toFixed(2)} MT</dd></div>
              <div><dt className="text-[11.5px] text-[var(--ink-3)]">Net weighed</dt><dd className="num text-[16px] font-semibold">{netOf(open)?.toFixed(2)} MT</dd></div>
              <div><dt className="text-[11.5px] text-[var(--ink-3)]">Variance</dt><dd className="num text-[16px] font-semibold text-[var(--bad)]">{varianceOf(open)}%</dd></div>
            </dl>
            <p className="text-[13px] text-[var(--ink-2)]">{open.material} · {open.party} · {open.vehicle}</p>
            <Field label="Resolution note (required)"><textarea className="field w-full" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Re-weighed; moisture adjustment agreed with party" /></Field>
            <div className="flex items-center justify-between"><Badge tone="amber">Vehicle cannot exit until cleared</Badge><button className="btn btn-primary" disabled={note.trim().length < 5} onClick={() => { clearWeigh(open.id, note); setOpen(null); }}>Clear exception &amp; release vehicle</button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
