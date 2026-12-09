"use client";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { DateField, Select } from "@/components/fields";
import { Drawer } from "@/components/Drawer";
import { Pager, usePaged } from "@/components/Pager";
import { useLeads } from "@/components/sales/LeadsContext";
import { Badge, Field, Kpi, Modal, PageHeader, Panel, Tabs, type Tone } from "@/components/ui";
import { delta } from "@/lib/agg";
import { fmtDateLong, fmtInt } from "@/lib/format";
import { END, inRange, leadStages, NOW, type Lead, type LeadStage } from "@/lib/history";
import { lakh } from "@/lib/metrics";
import { usePeriod } from "@/lib/period";
import { useAuth } from "@/lib/auth";

const tone: Record<LeadStage, Tone> = { New: "neutral", Contacted: "brand", "Requirement captured": "brand", Quoted: "amber", Negotiation: "warn", Won: "ok", Lost: "bad" };
const sources = ["Website enquiry", "Dealer referral", "Tender portal", "Walk-in", "Existing customer", "Trade fair", "Cold outreach"];

function Page() {
  const { leads, setStage, note, schedule, add } = useLeads();
  const p = usePeriod();
  const { user } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const openId = sp.get("id");
  const [q, setQ] = useState(""); const [stage, setStageF] = useState("All"); const [owner, setOwner] = useState("All"); const [src, setSrc] = useState("All");
  const [view, setView] = useState<"table" | "board">("table");
  const [adding, setAdding] = useState(false);
  const [txt, setTxt] = useState(""); const [lostWhy, setLostWhy] = useState("Price");
  const [form, setForm] = useState({ company: "", contact: "", phone: "", city: "Ahmedabad", source: "Website enquiry", product: "TMT", qty: 100 });

  const hi = p.to === END ? NOW : p.to; // leads logged today belong to the open period
  const inP = useMemo(() => leads.filter((l) => inRange(l.created, p.from, hi)), [leads, p.from, hi]);
  const prevP = useMemo(() => leads.filter((l) => inRange(l.created, p.prevFrom, p.prevTo)), [leads, p.prevFrom, p.prevTo]);
  const rows = useMemo(() => inP.filter((l) => (stage === "All" || l.stage === stage) && (owner === "All" || l.owner === owner) && (src === "All" || l.source === src) && (!q.trim() || `${l.company} ${l.id} ${l.city} ${l.contact}`.toLowerCase().includes(q.toLowerCase()))), [inP, stage, owner, src, q]);
  const pg = usePaged(rows, 12);
  const won = inP.filter((l) => l.stage === "Won"), lost = inP.filter((l) => l.stage === "Lost"), open = inP.filter((l) => !["Won", "Lost"].includes(l.stage));
  const conv = won.length + lost.length ? (won.length / (won.length + lost.length)) * 100 : 0;
  const cur = leads.find((l) => l.id === openId) ?? null;
  const close = () => router.replace("/sales/leads");
  const owners = [...new Set(leads.map((l) => l.owner))];
  const rate = (l: Lead) => (l.qty ? l.value / l.qty : 0);

  return (
    <div className="rise">
      <PageHeader eyebrow="Sales" title="Leads" lede={user?.role === "sales" ? `Leads assigned to ${user.owner}.` : "Every enquiry from first contact to order, with owner and next action."}
        actions={<button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={14} /> New lead</button>} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="New leads" value={inP.length} delta={delta(inP.length, prevP.length)} sub={`${open.length} still open`} />
        <Kpi label="Open pipeline" value={lakh(open.reduce((a, l) => a + l.value, 0))} sub={`${fmtInt(open.reduce((a, l) => a + l.qty, 0))} MT expected`} tone="brand" />
        <Kpi label="Won" value={won.length} tone="ok" sub={`${lakh(won.reduce((a, l) => a + l.value, 0))} · ${fmtInt(won.reduce((a, l) => a + l.qty, 0))} MT`} />
        <Kpi label="Win rate" value={conv.toFixed(0)} unit="%" sub={`${lost.length} lost · top reason ${topReason(lost)}`} />
      </div>

      <Panel className="mt-4" title={view === "table" ? "Lead register" : "Pipeline board"} sub={`${rows.length} leads created in the selected period`} flush
        actions={<>
          <div className="relative"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-3)]" /><input className="field w-[190px] pl-8" placeholder="Search lead, city…" value={q} onChange={(e) => { setQ(e.target.value); pg.setPage(1); }} aria-label="Search leads" /></div>
          <Select className="field" value={stage} onChange={(e) => { setStageF(e.target.value); pg.setPage(1); }} aria-label="Stage"><option value="All">Any stage</option>{leadStages.map((s) => <option key={s}>{s}</option>)}</Select>
          {user?.role !== "sales" && <Select className="field" value={owner} onChange={(e) => { setOwner(e.target.value); pg.setPage(1); }} aria-label="Owner"><option value="All">Any owner</option>{owners.map((o) => <option key={o}>{o}</option>)}</Select>}
          <Select className="field" value={src} onChange={(e) => { setSrc(e.target.value); pg.setPage(1); }} aria-label="Source"><option value="All">Any source</option>{sources.map((s) => <option key={s}>{s}</option>)}</Select>
          <Tabs tabs={[{ id: "table", label: "Table" }, { id: "board", label: "Board" }]} value={view} onChange={setView} />
        </>}>
        {view === "table" ? (
          <>
            <table className="tbl">
              <thead><tr><th>Lead</th><th>Requirement</th><th className="r">Value</th><th>Stage</th><th>Owner</th><th>Created</th><th>Next action</th></tr></thead>
              <tbody>
                {pg.slice.map((l) => (
                  <tr key={l.id} className="cursor-pointer hover:bg-[#f6f8fa]" onClick={() => router.replace(`/sales/leads?id=${l.id}`)}>
                    <td className="font-medium">{l.company}<div className="num text-[11.5px] font-normal text-[var(--ink-3)]">{l.id} · {l.city} · {l.source}</div></td>
                    <td>{l.product}<div className="text-[11.5px] text-[var(--ink-3)]">{l.qty} MT</div></td><td className="r num">{lakh(l.value)}</td>
                    <td><Badge tone={tone[l.stage]}>{l.stage}</Badge></td><td>{l.owner}</td><td className="num whitespace-nowrap text-[12.5px]">{fmtDateLong(l.created)}</td>
                    <td className={`num whitespace-nowrap text-[12.5px] ${l.nextAction && l.nextAction < "2026-12-09" ? "font-semibold text-[var(--bad)]" : ""}`}>{l.nextAction ? fmtDateLong(l.nextAction) : "—"}</td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-[var(--ink-3)]">No leads in this period match the filters.</td></tr>}
              </tbody>
            </table>
            <Pager p={pg} />
          </>
        ) : (
          <div className="grid auto-cols-[minmax(210px,1fr)] grid-flow-col gap-3 overflow-x-auto p-4">
            {leadStages.map((s) => {
              const col = rows.filter((l) => l.stage === s);
              return (
                <div key={s} className="rounded-[6px] bg-[#f4f6f8] p-2">
                  <div className="mb-2 flex items-center justify-between px-1 text-[12px] font-semibold"><span>{s}</span><span className="num text-[var(--ink-3)]">{col.length} · {lakh(col.reduce((a, l) => a + l.value, 0))}</span></div>
                  <ul className="space-y-2">{col.slice(0, 8).map((l) => (
                    <li key={l.id}><button className="w-full rounded-[4px] border border-[var(--line)] bg-white p-2.5 text-left hover:border-[var(--brand)]" onClick={() => router.replace(`/sales/leads?id=${l.id}`)}>
                      <div className="text-[13px] font-medium">{l.company}</div><div className="mt-0.5 text-[11.5px] text-[var(--ink-3)]">{l.product} · {l.qty} MT · {lakh(l.value)}</div><div className="mt-1 text-[11.5px] text-[var(--ink-2)]">{l.owner}</div>
                    </button></li>))}{col.length > 8 && <li className="px-1 text-[11.5px] text-[var(--ink-3)]">+{col.length - 8} more</li>}</ul>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <Drawer open={!!cur} onClose={close} title={cur?.company ?? ""} sub={cur && <span className="num">{cur.id} · created {fmtDateLong(cur.created)}</span>}>
        {cur && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-[13px]">
              {[["Contact", `${cur.contact} · ${cur.phone}`], ["City", cur.city], ["Source", cur.source], ["Owner", cur.owner], ["Requirement", `${cur.product} · ${cur.qty} MT`], ["Expected value", `${lakh(cur.value)} @ ₹${fmtInt(rate(cur))}/MT`]].map(([a, b]) => <div key={a}><div className="text-[11.5px] font-medium text-[var(--ink-3)]">{a}</div><div className="font-medium">{b}</div></div>)}
            </div>
            <div>
              <div className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Stage</div>
              <div className="flex flex-wrap items-center gap-2">
                <Select className="field w-[220px]" value={cur.stage} onChange={(e) => setStage(cur.id, e.target.value as LeadStage, lostWhy)} aria-label="Lead stage">{leadStages.map((s) => <option key={s}>{s}</option>)}</Select>
                <Select className="field w-[200px]" value={cur.lostReason ?? lostWhy} onChange={(e) => { setLostWhy(e.target.value); if (cur.stage === "Lost") setStage(cur.id, "Lost", e.target.value); }} aria-label="Loss reason"><option>Price</option><option>Chose another supplier</option><option>Project postponed</option><option>Credit terms</option><option>Delivery timeline</option></Select>
                <Badge tone={tone[cur.stage]}>{cur.stage}</Badge>
              </div>
              <p className="mt-1 text-[11.5px] text-[var(--ink-3)]">The loss reason applies when the stage is Lost.</p>
            </div>
            {!["Won", "Lost"].includes(cur.stage) && (
              <Field label="Next action date"><DateField className="w-[200px]" value={cur.nextAction ?? ""} onChange={(v) => schedule(cur.id, v)} aria-label="Next action date" /></Field>
            )}
            <div>
              <div className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Activity</div>
              <div className="mb-3 flex gap-2"><input className="field flex-1" placeholder="Add a call note or update…" value={txt} onChange={(e) => setTxt(e.target.value)} aria-label="Activity note" /><button className="btn btn-primary" disabled={!txt.trim()} onClick={() => { note(cur.id, txt.trim()); setTxt(""); }}>Add</button></div>
              <ol className="space-y-2 border-l-2 border-[var(--line)] pl-4">{cur.activities.map((a, i) => <li key={i} className="relative text-[13px]"><span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-[var(--brand)]" /><span className="num text-[11.5px] text-[var(--ink-3)]">{fmtDateLong(a.at)}</span><div>{a.text}</div></li>)}</ol>
            </div>
          </div>
        )}
      </Drawer>

      <Modal open={adding} onClose={() => setAdding(false)} title="New lead">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Company"><input className="field w-full" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} autoFocus /></Field>
          <Field label="Contact person"><input className="field w-full" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Field>
          <Field label="Phone"><input className="field num w-full" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91" /></Field>
          <Field label="City"><input className="field w-full" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
          <Field label="Source"><Select className="field w-full" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>{sources.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <Field label="Product"><Select className="field w-full" value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })}>{["TMT", "Billets", "Sponge iron", "Binding wire"].map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <Field label="Quantity (MT)"><input type="number" className="field num w-full" value={form.qty} onChange={(e) => setForm({ ...form, qty: Number(e.target.value) })} /></Field>
          <div className="col-span-2 flex justify-end gap-2"><button className="btn" onClick={() => setAdding(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={!form.company.trim()} onClick={() => { const rt = { TMT: 54800, Billets: 39100, "Sponge iron": 23200, "Binding wire": 61800 }[form.product] ?? 50000; const l = add({ ...form, value: form.qty * rt, owner: user?.owner ?? "R. Sharma" }); setAdding(false); router.replace(`/sales/leads?id=${l.id}`); }}>Create lead</button></div>
        </div>
      </Modal>
    </div>
  );
}
function topReason(lost: Lead[]) { const m = new Map<string, number>(); lost.forEach((l) => m.set(l.lostReason ?? "", (m.get(l.lostReason ?? "") ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "n/a"; }
export default function LeadsPage() { return <Suspense><Page /></Suspense>; }
