"use client";
import { useState } from "react";
import { Bot, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { DateField, Select } from "@/components/fields";
import { useCrr } from "@/components/crr/CrrContext";
import { Badge, Callout, Field, Modal, Panel, Stat } from "@/components/ui";
import { faqs } from "@/lib/data";
import { fmtINR } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { CrrCustomer } from "@/lib/types";

const chIcon = { WhatsApp: MessageCircle, Email: Mail, Voice: Phone };

export default function Requirements() {
  const { can } = useStore();
  const { customers: cust, patch } = useCrr();
  const [flt, setFlt] = useState<"All" | CrrCustomer["status"] | "Overdue">("All");
  const [reqFor, setReqFor] = useState<CrrCustomer | null>(null);
  const [quoteFor, setQuoteFor] = useState<CrrCustomer | null>(null);
  const [req, setReq] = useState({ product: "", size: "", qty: 20, delivery: "2026-12-20" });
  const [q, setQ] = useState({ rate: 0, qty: 20, terms: "50% advance, balance against delivery", valid: 3 });
  const [sentQuote, setSentQuote] = useState<string | null>(null);
  const [faq, setFaq] = useState(0);
  const [log, setLog] = useState<{ q: string; a: string; esc: boolean }[]>([]);
  const canQuote = can("quote");

  const interested = cust.filter((c) => c.status === "Interested").length;
  const pending = cust.filter((c) => c.status === "Pending Quote").length;
  const quoted = cust.filter((c) => c.status === "Quoted").length;
  const overdue = cust.filter((c) => c.daysToReorder < 0).length;
  const shown = cust.filter((c) => (flt === "All" ? true : flt === "Overdue" ? c.daysToReorder < 0 : c.status === flt)).sort((a, b) => a.daysToReorder - b.daysToReorder);
  const sendFollow = (c: CrrCustomer) => patch(c.id, { status: "Follow-up Sent", followUpToday: false }, `Automated ${c.channel} follow-up sent; salesperson ${c.salesperson} notified`);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Interested customers" value={interested} tone="brand" sub="Awaiting requirement details" />
        <Stat label="Pending quotations" value={pending} tone="warn" sub="Ready for pricing entry" />
        <Stat label="Quotations sent" value={quoted} tone="ok" sub="Approved by salesperson" />
        <Stat label="Overdue follow-ups" value={overdue} tone={overdue ? "bad" : "ok"} sub="Action required by sales" />
      </div>

      <Panel title="Reorder pipeline" flush
        actions={<Select className="field" value={flt} onChange={(e) => setFlt(e.target.value as typeof flt)} aria-label="Filter"><option>All</option><option>Overdue</option><option>Follow-up Due</option><option>Follow-up Sent</option><option>Interested</option><option>Pending Quote</option><option>Quoted</option><option>Not contacted</option></Select>}>
        <div className="max-h-[520px] overflow-auto">
          <table className="tbl">
            <thead className="sticky top-0"><tr><th>Customer</th><th>Last product / grade</th><th>Expected reorder</th><th>Status</th><th>Salesperson</th><th /></tr></thead>
            <tbody>
              {shown.map((c) => {
                const Ch = chIcon[c.channel];
                return (
                  <tr key={c.id}>
                    <td className="font-medium">{c.name}<div className="flex items-center gap-1 text-[11px] font-normal text-[var(--ink-3)]"><Ch size={11} />{c.channel} · cycle ~{c.cycleDays} d{c.followUpToday ? " · follow-up today" : ""}</div></td>
                    <td className="text-[12.5px]">{c.product} · {c.grade}</td>
                    <td className={`num ${c.daysToReorder < 0 ? "font-semibold text-[var(--bad)]" : ""}`}>{c.daysToReorder < 0 ? `Overdue by ${-c.daysToReorder} ${-c.daysToReorder === 1 ? "day" : "days"}` : `Due in ${c.daysToReorder} ${c.daysToReorder === 1 ? "day" : "days"}`}</td>
                    <td><Badge tone={c.status === "Interested" ? "brand" : c.status === "Pending Quote" ? "warn" : c.status === "Quoted" ? "ok" : c.status === "Follow-up Due" ? "amber" : "neutral"}>{c.status}</Badge></td>
                    <td>{c.salesperson}</td>
                    <td className="r whitespace-nowrap">
                      {(c.status === "Not contacted" || c.status === "Follow-up Due") && <button className="btn btn-sm" onClick={() => sendFollow(c)}><Send size={12} /> Send follow-up</button>}
                      {(c.status === "Follow-up Sent" || c.status === "Interested") && <button className="btn btn-sm" onClick={() => { setReqFor(c); setReq({ product: c.product, size: c.grade, qty: 20, delivery: "2026-12-20" }); }}>Capture requirement</button>}
                      {c.status === "Pending Quote" && <button className="btn btn-primary btn-sm" disabled={!canQuote} title={canQuote ? undefined : "Only the salesperson / management enters pricing"} onClick={() => { setQuoteFor(c); setQ({ rate: 0, qty: 20, terms: "50% advance, balance against delivery", valid: 3 }); setSentQuote(null); }}>Enter pricing</button>}
                      {c.status === "Quoted" && <span className="text-[12px] text-[var(--ink-3)]">Sent</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Callout kind="warn" title="Important:">AI never determines or communicates binding steel prices. Final pricing and commercial terms are always entered and approved by the salesperson.</Callout>

      <Panel title="AI customer query handling" sub="Try a customer message. Only predefined answers are given; commercial questions are escalated.">
        <div className="flex gap-2"><Select className="field min-w-0 flex-1" value={faq} onChange={(e) => setFaq(Number(e.target.value))} aria-label="Customer question">{faqs.map((f, i) => <option key={f.q} value={i}>{f.q}</option>)}</Select><button className="btn btn-primary" onClick={() => setLog((l) => [{ q: faqs[faq].q, a: faqs[faq].a, esc: faqs[faq].escalate }, ...l])}><Bot size={14} /> Ask</button></div>
        <ul className="mt-3 space-y-2">
          {log.length === 0 && <li className="text-[12.5px] text-[var(--ink-3)]">Conversation summaries are recorded here.</li>}
          {log.map((l, i) => (
            <li key={i} className="rounded-[4px] border border-[var(--line-soft)] bg-[#fafbfc] p-2.5 text-[12.5px]">
              <div className="font-medium">Customer: {l.q}</div><div className="mt-1 text-[var(--ink-2)]">AI: {l.a}</div>
              {l.esc && <div className="mt-1.5"><Badge tone="warn">Escalated to salesperson</Badge></div>}
            </li>
          ))}
        </ul>
      </Panel>

      <Modal open={!!reqFor} onClose={() => setReqFor(null)} title={reqFor ? `Capture requirement · ${reqFor.name}` : ""}>
        {reqFor && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Product"><input className="field w-full" value={req.product} onChange={(e) => setReq({ ...req, product: e.target.value })} /></Field>
            <Field label="Grade / size"><input className="field w-full" value={req.size} onChange={(e) => setReq({ ...req, size: e.target.value })} /></Field>
            <Field label="Quantity (MT)"><input type="number" className="field num w-full" value={req.qty} onChange={(e) => setReq({ ...req, qty: Number(e.target.value) })} /></Field>
            <Field label="Expected delivery"><DateField className="w-full" value={req.delivery} onChange={(v) => setReq({ ...req, delivery: v })} aria-label="Expected delivery" /></Field>
            <div className="col-span-2 text-[12px] text-[var(--ink-3)]">Salesperson ownership: {reqFor.salesperson} · Follow-up status moves to “Pending Quote”.</div>
            <div className="col-span-2 flex justify-end gap-2"><button className="btn" onClick={() => setReqFor(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { patch(reqFor.id, { status: "Pending Quote", product: req.product, grade: req.size }, `Requirement captured: ${req.product} ${req.size}, ${req.qty} MT by ${req.delivery}`); setReqFor(null); }}>Save requirement</button></div>
          </div>
        )}
      </Modal>

      <Modal open={!!quoteFor} onClose={() => setQuoteFor(null)} title={quoteFor ? `Quotation · ${quoteFor.name}` : ""} wide>
        {quoteFor && !sentQuote && (
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 text-[13px] text-[var(--ink-2)]">{quoteFor.product} · {quoteFor.grade}. The salesperson enters rates and terms; nothing is priced automatically.</div>
            <Field label="Rate (₹ per MT)"><input type="number" className="field num w-full" value={q.rate || ""} onChange={(e) => setQ({ ...q, rate: Number(e.target.value) })} placeholder="Enter rate" autoFocus /></Field>
            <Field label="Quantity (MT)"><input type="number" className="field num w-full" value={q.qty} onChange={(e) => setQ({ ...q, qty: Number(e.target.value) })} /></Field>
            <Field label="Commercial terms"><input className="field w-full" value={q.terms} onChange={(e) => setQ({ ...q, terms: e.target.value })} /></Field>
            <Field label="Validity (days)"><input type="number" className="field num w-full" value={q.valid} onChange={(e) => setQ({ ...q, valid: Number(e.target.value) })} /></Field>
            <div className="col-span-2 flex items-center justify-between border-t border-[var(--line-soft)] pt-3"><span className="text-[13px]">Basic value <strong className="num">{fmtINR(q.rate * q.qty)}</strong> <span className="text-[var(--ink-3)]">+ GST</span></span><button className="btn btn-primary" disabled={q.rate <= 0 || q.qty <= 0} onClick={() => { const no = `QTN-2026-${String(1200 + Number(quoteFor.id.slice(1)))}`; setSentQuote(no); patch(quoteFor.id, { status: "Quoted" }, `Quotation ${no} approved by ${quoteFor.salesperson} and sent`); }}>Approve terms &amp; generate quotation</button></div>
          </div>
        )}
        {quoteFor && sentQuote && (
          <div className="rounded-[4px] border border-[var(--line)] p-4 text-[13px]">
            <div className="flex justify-between"><strong className="text-[15px]">Quotation {sentQuote}</strong><Badge tone="ok">Sent via {quoteFor.channel}</Badge></div>
            <p className="mt-2 text-[var(--ink-2)]">To: {quoteFor.name} · Prepared by: {quoteFor.salesperson}</p>
            <table className="tbl mt-3"><thead><tr><th>Item</th><th className="r">Qty (MT)</th><th className="r">Rate / MT</th><th className="r">Value</th></tr></thead><tbody><tr><td>{quoteFor.product} · {quoteFor.grade}</td><td className="r num">{q.qty}</td><td className="r num">{fmtINR(q.rate)}</td><td className="r num">{fmtINR(q.rate * q.qty)}</td></tr></tbody></table>
            <p className="mt-3 text-[var(--ink-2)]">Terms: {q.terms} · Valid {q.valid} days · GST extra</p>
            <div className="mt-3 flex justify-end"><button className="btn btn-primary" onClick={() => setQuoteFor(null)}>Done</button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
