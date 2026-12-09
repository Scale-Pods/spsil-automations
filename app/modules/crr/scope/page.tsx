import { Bullets, Callout, Chevrons, Panel } from "@/components/ui";

const blocks: { n: number; t: string; items: string[]; note?: string }[] = [
  { n: 1, t: "Customer Purchase Intelligence", items: ["Import historical purchase data from SAP/ERP or available structured records", "Analyse customer-wise purchasing history and purchase frequency", "Identify reorder interval analysis for each customer", "Track customer-specific product and grade preferences", "Identify customers approaching expected reorder dates", "Highlight inactive or declining customers"] },
  { n: 2, t: "Automated Predictive Follow-up", items: ["Identify customers due for repeat purchase", "Trigger automated WhatsApp, email and optional voice follow-ups", "Track responses and interest", "Notify the assigned salesperson"] },
  { n: 3, t: "Requirement Capture Portal", items: ["Customer name", "Product and grade", "Size and quantity", "Expected delivery requirement", "Follow-up status", "Salesperson ownership", "Customer interaction history"] },
  { n: 4, t: "Quotation Generation", items: [], note: "Quotations are generated after the salesperson approves rates and terms, linked to captured customer requirements." },
  { n: 5, t: "AI Customer Query Handling", items: ["Answer predefined product-related questions", "Provide basic quotation status", "Capture customer requirements", "Escalate commercial negotiations and pricing questions to the salesperson", "Record conversation summaries"] },
];
const tiers = [["Tier A", "More than 3,000 MT ordered"], ["Tier B", "1,000 to 3,000 MT"], ["Tier C", "200 to 999 MT"], ["Tier D", "Below 200 MT"]];
const alerts = [["Reactivation", "Dormant or overdue customers"], ["Reminder", "Reorder due within 14 days"], ["Restock", "Rising trend, Tier A or B"], ["Liquidation", "Declining order volume"], ["Monitor", "Normal cycle, no action yet"]];

export default function Scope() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3">
          {blocks.map((b) => (
            <div key={b.n} className="flex overflow-hidden rounded-[6px] border border-[var(--line)] bg-white">
              <div className="num flex w-[52px] shrink-0 items-center justify-center bg-[#e7e9f7] text-[18px] font-semibold text-[#3a4194]">{b.n}</div>
              <div className="min-w-0 flex-1 px-4 py-3"><h3 className="mb-1.5 text-[14px] font-semibold">{b.t}</h3>{b.items.length > 0 && <Bullets items={b.items} />}{b.note && <p className="text-[13px] text-[var(--ink-2)]">{b.note}</p>}</div>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <Panel title="Customer tiers" sub="By cumulative ordered quantity" flush><table className="tbl"><tbody>{tiers.map(([a, b]) => <tr key={a}><td className="font-medium">{a}</td><td className="text-[var(--ink-2)]">{b}</td></tr>)}</tbody></table></Panel>
          <Panel title="Alert classes" flush><table className="tbl"><tbody>{alerts.map(([a, b]) => <tr key={a}><td className="font-medium">{a}</td><td className="text-[var(--ink-2)]">{b}</td></tr>)}</tbody></table></Panel>
        </div>
      </div>
      <Panel title="Quotation automation workflow">
        <Chevrons steps={["Historical customer data", "Reorder opportunity", "Customer follow-up", "Requirement captured", "Salesperson approves commercial terms", "Quotation generated and sent"]} active={5} />
        <p className="mt-3 text-[13px] text-[var(--ink-2)]">Outcome this module is designed to improve: timely follow-up with existing customers and fewer missed repeat-order opportunities.</p>
      </Panel>
      <Callout kind="warn" title="Important:">AI never determines or communicates binding steel prices. Final pricing and commercial terms are always entered and approved by the salesperson.</Callout>
      <div className="rounded-[6px] border border-[var(--line)] bg-white p-4 text-[13px]"><p className="font-semibold text-[var(--amber-ink)]">Optional implementation price: ₹1,55,000 + GST. Future-phase module, not part of the core PPC + HR engagement.</p></div>
    </div>
  );
}
