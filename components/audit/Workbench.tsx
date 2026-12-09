"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { FileText, RotateCcw, Save, Upload } from "lucide-react";
import { Select } from "@/components/fields";
import { Callout, Panel, StatusBadge } from "@/components/ui";
import { docLabel, runAudit, type DocKey, type Side } from "@/lib/audit-engine";
import { sampleSets, type AuditRecord, type FieldData } from "@/lib/audit-data";
import { docsFor, ResultTabs } from "./parts";
import { useAudits } from "./AuditContext";

const docHelp: Record<string, string> = {
  invoice: "Bill with invoice number, GSTIN, amount, weight, HSN, addresses",
  eway: "Transport permit: vehicle, weight, parties",
  lr: "Lorry receipt: vehicle, weight, LR number",
  grn: "Warehouse receipt: batch, quantity, receiving date",
  sheet: "Internal record of the same sale",
};
const salesHelp: Record<string, string> = { invoice: "Customer invoice raised by SPSIL" };

const blank = (side: Side): FieldData => Object.fromEntries(
  (side === "Purchase"
    ? ["invoiceNo", "date", "supplier", "gstin", "amount", "weight", "vehicle", "hsn", "product", "batch", "billTo", "shipTo", "ewayNo", "lrNo"]
    : ["orderNo", "partyOrderNo", "broker", "billTo", "rate", "qty", "terms", "size", "length"]).map((k) => [k, {}]));

export function Workbench({ side }: { side: Side }) {
  const { save } = useAudits();
  const docs = docsFor(side);
  const samples = useMemo(() => sampleSets(side), [side]);
  const [data, setData] = useState<FieldData>(blank(side));
  const [files, setFiles] = useState<Partial<Record<DocKey, string>>>({});
  const [pick, setPick] = useState("");
  const [saved, setSaved] = useState<AuditRecord | null>(null);
  const run = useMemo(() => runAudit(side, data), [side, data]);

  const loaded = pick !== "";
  const load = (id: string) => {
    setPick(id); setSaved(null);
    const r = samples.find((s) => s.id === id);
    if (!r) { setData(blank(side)); setFiles({}); return; }
    setData(JSON.parse(JSON.stringify(r.data)));
    setFiles(Object.fromEntries(docs.map((d) => [d, `${r.ref.replace(/\W+/g, "-")}_${d}.pdf`])));
  };
  const edit = (f: string, d: DocKey, v: string) => { setSaved(null); setData((x) => ({ ...x, [f]: { ...x[f], [d]: v } })); };

  const filled = Object.values(data).some((v) => Object.values(v).some((s) => (s ?? "").trim()));
  const meta = side === "Purchase"
    ? { ref: data.invoiceNo?.invoice ?? "", party: data.supplier?.invoice ?? "", material: data.product?.invoice ?? "" }
    : { ref: data.orderNo?.invoice ?? "", party: data.billTo?.invoice ?? "", material: data.size?.invoice ? `TMT ${data.size.invoice} mm` : "" };
  const canSave = meta.ref.trim() !== "" && meta.party.trim() !== "";

  return (
    <div className="space-y-4">
      <Panel title="1 · Documents"
        sub={side === "Purchase" ? "Upload the four supplier documents for one consignment." : "Upload the sales invoice and the matching internal sheet."}
        actions={<><span className="text-[12px] text-[var(--ink-3)]">Try a sample set</span><Select className="field w-[260px] max-w-full" value={pick} onChange={(e) => load(e.target.value)} aria-label="Sample document set"><option value="">Blank. Enter values by hand</option>{samples.map((s) => <option key={s.id} value={s.id}>{s.ref} · {s.party}</option>)}</Select></>}>
        <div className={`grid gap-3 ${docs.length === 4 ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-2"}`}>
          {docs.map((d) => <DropCard key={d} doc={d} help={side === "Sales" && d === "invoice" ? salesHelp.invoice : docHelp[d]} file={files[d]} onFile={(n) => { setFiles((f) => ({ ...f, [d]: n })); if (!filled) setPick(""); }} />)}
        </div>
        <p className="mt-3 text-[12px] text-[var(--ink-3)]">Automatic extraction (OCR / AI) is connected during implementation. In this demo, load a sample set or type values directly into the comparison table below. The verification rules run live on whatever is in the table.</p>
      </Panel>

      <Panel title="2 · Comparison & result" sub="Edit any cell and the checks re-run instantly." flush={false}
        actions={<>{filled && <><StatusBadge s={run.status} /><span className="num rounded-[4px] bg-[#eef0f3] px-2 py-1 text-[12.5px] font-semibold">{run.score} / 100</span></>}
          <button className="btn btn-sm" onClick={() => load("")} disabled={!filled && !loaded}><RotateCcw size={13} /> Clear</button></>}>
        {!filled && <div className="mb-3"><Callout>Load a sample set above, or type values into the table below. Results appear as soon as there is something to compare.</Callout></div>}
        <ResultTabs side={side} run={run} onEdit={edit} />
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--line)] bg-white px-4 py-3">
        <div className="text-[13px]">{saved ? <>Saved to history as <strong className="num">{saved.ref}</strong>. <Link href="/modules/audit-checker/history" className="font-medium text-[var(--brand)] underline">Open history to approve or reject</Link></> : <span className="text-[var(--ink-2)]">Save the audit to History so the authorised reviewer can approve or reject it.</span>}</div>
        <button className="btn btn-primary" disabled={!canSave || !!saved} onClick={() => setSaved(save(side, data, meta))}><Save size={14} /> Save to history</button>
      </div>
    </div>
  );
}

function DropCard({ doc, help, file, onFile }: { doc: DocKey; help: string; file?: string; onFile: (name: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onFile(f.name); }}
      className={`rounded-[6px] border-2 border-dashed p-3 ${over ? "border-[var(--brand)] bg-[var(--brand-wash)]" : file ? "border-[#bfe0cd] bg-[#f4fbf7]" : "border-[var(--line)] bg-[#fafbfc]"}`}>
      <div className="flex items-center gap-2 text-[13px] font-semibold"><FileText size={15} className="text-[var(--brand)]" />{docLabel[doc]}</div>
      <p className="mt-1 min-h-[32px] text-[11.5px] text-[var(--ink-3)]">{help}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-[12px] text-[var(--ink-2)]" title={file}>{file ?? "No file"}</span>
        <button className="btn btn-sm shrink-0" onClick={() => ref.current?.click()}><Upload size={12} /> {file ? "Replace" : "Upload"}</button>
      </div>
      <input ref={ref} type="file" accept=".pdf,.png,.jpg,.jpeg" className="hidden" aria-label={`Upload ${docLabel[doc]}`} onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f.name); e.target.value = ""; }} />
    </div>
  );
}
