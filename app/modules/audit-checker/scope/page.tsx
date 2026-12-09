import { Bullets, Callout, NumberedSteps, Panel } from "@/components/ui";
import { purchaseFields, salesFields } from "@/lib/audit-engine";

const validation = [
  ["Supplier name and GSTIN", "PO vs Invoice"], ["Invoice number and PO reference", "Invoice vs PO"], ["Material description and grade", "PO vs Invoice vs GRN"],
  ["Quantity and weight", "PO vs GRN vs LR"], ["Unit rate and total value", "PO vs Invoice"], ["GST and taxes", "Invoice vs GST rules"],
  ["Vehicle number and transport details", "LR vs GRN"], ["Duplicate invoice identification", "Invoice history"], ["Missing documentation", "Document checklist"],
];
const Doc = ({ t, d, cls }: { t: string; d: string; cls: string }) => (
  <div className={`absolute w-[42%] rounded-[8px] border border-[#b7bde3] bg-[#e7e9f7] p-3 text-center ${cls}`}><div className="text-[13px] font-semibold">{t}</div><div className="text-[11.5px] text-[var(--ink-2)]">{d}</div></div>
);
const FieldTable = ({ rows }: { rows: typeof purchaseFields }) => (
  <table className="tbl"><thead><tr><th>Field</th><th>Rule</th></tr></thead><tbody>{rows.map((f) => <tr key={f.key}><td className="font-medium">{f.label}</td><td className="text-[12.5px] text-[var(--ink-2)]">{f.hint}</td></tr>)}</tbody></table>
);

export default function Scope() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[1fr_1.1fr]">
        <Panel title="Purchase-side verification" sub="Four source documents reconcile to the purchase order">
          <div className="relative mx-auto h-[300px] max-w-[460px]">
            <Doc t="Weighbridge Docs" d="Gross/net weight verification" cls="left-0 top-0" />
            <Doc t="Supplier Invoice" d="Invoice matching supplier details" cls="right-0 top-0" />
            <Doc t="Goods Received Note" d="Quantity and condition confirmation" cls="bottom-0 left-0" />
            <Doc t="Lorry Receipt" d="Transport proof and delivery date" cls="bottom-0 right-0" />
            <div className="absolute left-1/2 top-1/2 flex h-[118px] w-[118px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#4a52b5] p-3 text-center text-[13px] font-semibold leading-tight text-white ring-[6px] ring-white">Purchase Order Linkage</div>
          </div>
        </Panel>
        <Panel title="Validation checks" flush>
          <table className="tbl"><thead><tr><th>Validation check</th><th>Compared documents</th></tr></thead><tbody>{validation.map(([a, b]) => <tr key={a}><td className="font-medium">{a}</td><td className="text-[var(--ink-2)]">{b}</td></tr>)}</tbody></table>
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_1.6fr]">
        <Panel title="Sales-side verification"><Bullets items={["Sales Order vs Sales Invoice", "Order quantity vs dispatch quantity", "Product grade and specifications", "Gate pass and supporting documents", "Other agreed commercial validation rules"]} /></Panel>
        <Panel title="Verification workflow"><NumberedSteps cols={3} steps={[{ t: "Document capture" }, { t: "AI extraction" }, { t: "Cross-validation" }, { t: "Exception identification" }, { t: "Human verification" }, { t: "Approval or rejection" }]} /></Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Field rules · purchase audit" sub="Invoice, e-way bill, LR copy and GRN" flush><FieldTable rows={purchaseFields} /></Panel>
        <Panel title="Field rules · sales audit" sub="Sales invoice against the internal sheet" flush><FieldTable rows={salesFields} /></Panel>
      </div>
      <h2 className="mt-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Verification status</h2>
      <div className="grid gap-3 md:grid-cols-3">
        {[["MATCH", "All configured checks passed."], ["REVIEW", "Minor discrepancies requiring human attention."], ["CRITICAL", "Significant mismatch, or a GSTIN mismatch, requiring authorised intervention."]].map(([s, d]) => (
          <div key={s} className="rounded-[6px] border border-[#cfd2ec] bg-[#e7e9f7] p-4"><span className="text-[14px] font-semibold">{s}</span><p className="mt-1 text-[12.5px] text-[var(--ink-2)]">{d}</p></div>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
        <Callout>AI findings support the authorised finance and commercial team and do not replace financial approval.</Callout>
        <div className="rounded-[6px] border border-[var(--line)] bg-white p-4 text-[13px]"><div className="text-[12px] font-medium text-[var(--ink-3)]">Outcome</div><p className="mt-1 font-semibold">Fewer unverified documents reaching approval, faster resolution.</p><p className="mt-2 font-semibold text-[var(--amber-ink)]">Optional implementation price: ₹1,35,000 + GST. Future-phase module, not part of the core PPC + HR engagement.</p></div>
      </div>
    </div>
  );
}
