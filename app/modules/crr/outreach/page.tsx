"use client";
import { Fragment, useMemo, useState } from "react";
import { Mail, MessageCircle, Pause, Phone, Play, Send } from "lucide-react";
import { Select } from "@/components/fields";
import { useCrr } from "@/components/crr/CrrContext";
import { Badge, Panel, Stat, type Tone } from "@/components/ui";
import { journey, type StepChannel, type StepRun } from "@/lib/crr-data";
import { fmtDateLong, TODAY } from "@/lib/format";
import { useStore } from "@/lib/store";

const Ico = { WhatsApp: MessageCircle, Email: Mail, Voice: Phone };
const tone = (s: string): Tone => (/read|answered|opened|positive/i.test(s) ? "ok" : /delivered|sent|neutral/i.test(s) ? "brand" : /no answer|voicemail/i.test(s) ? "warn" : "neutral");
const stTone: Record<string, Tone> = { "Not started": "neutral", "In progress": "brand", Responded: "ok", Stopped: "bad", Completed: "amber" };
const time = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

function Cell({ s }: { s: StepRun }) {
  if (!s.at) return <span className="text-[var(--ink-3)]">·</span>;
  return <div><Badge tone={tone(s.status!)}>{s.status}</Badge><div className="num mt-0.5 text-[10.5px] text-[var(--ink-3)]">{time(s.at)}</div></div>;
}

export default function Outreach() {
  const { outreach, customers, sendNext, stop, resume } = useCrr();
  const { can } = useStore();
  const [ch, setCh] = useState<"All" | StepChannel>("All");
  const [st, setSt] = useState("All");
  const [open, setOpen] = useState<string | null>(null);
  const canAct = can("quote") || can("approve-procurement") || can("audit-decision");

  const touches = (c: StepChannel) => outreach.reduce((n, o) => n + o.steps.filter((s) => s.at && s.step.channel === c).length, 0);
  const rows = useMemo(() => outreach.filter((o) => (st === "All" || o.status === st) && (ch === "All" || o.steps.some((s) => s.at && s.step.channel === ch))), [outreach, st, ch]);
  const voice = outreach.flatMap((o) => o.steps.filter((s) => s.at && s.step.channel === "Voice" && s.status === "Answered"));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="WhatsApp messages" value={touches("WhatsApp")} sub="Approved templates only" />
        <Stat label="Emails" value={touches("Email")} sub="Summary and options" />
        <Stat label="Voice calls" value={touches("Voice")} sub={`${voice.length} answered · optional voice add-on`} />
        <Stat label="Replies captured" value={outreach.filter((o) => o.responded).length} tone="ok" sub="Salesperson notified on each reply" />
      </div>

      <Panel title="Automated follow-up journey" sub="Each customer follows the same cadence from their outreach start date. Replies stop automated steps and notify the salesperson.">
        <ol className="flex flex-wrap gap-2">
          {journey.map((s) => { const I = Ico[s.channel]; return (
            <li key={s.n} className="flex min-w-[170px] flex-1 items-center gap-2.5 rounded-[6px] border border-[var(--line)] bg-[#fafbfc] px-3 py-2">
              <span className="num flex h-7 w-7 items-center justify-center rounded-full bg-[var(--brand-tint)] text-[12px] font-semibold text-[var(--brand-ink)]">D{s.day}</span>
              <span className="min-w-0 text-[12.5px]"><span className="flex items-center gap-1 font-semibold"><I size={13} />{s.channel}</span><span className="block truncate text-[11.5px] text-[var(--ink-3)]">{s.label.split("·")[1]?.trim() ?? s.label}</span></span>
            </li>); })}
        </ol>
      </Panel>

      <Panel title="Customer journeys" sub={`${rows.length} customers · as of ${fmtDateLong(TODAY)}`} flush
        actions={<>
          <Select className="field" value={ch} onChange={(e) => setCh(e.target.value as typeof ch)} aria-label="Channel"><option value="All">Any channel</option><option>WhatsApp</option><option>Email</option><option>Voice</option></Select>
          <Select className="field" value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status"><option value="All">Any status</option><option>Not started</option><option>In progress</option><option>Responded</option><option>Completed</option><option>Stopped</option></Select>
        </>}>
        <div className="max-h-[560px] overflow-auto">
          <table className="tbl">
            <thead className="sticky top-0 z-[1]"><tr><th>Customer</th><th>Started</th>{journey.map((s) => <th key={s.n}>{s.channel} · D{s.day}</th>)}<th>Status</th><th /></tr></thead>
            <tbody>
              {rows.map((o) => {
                const c = customers.find((x) => x.id === o.id)!;
                const live = o.status === "In progress" || o.status === "Not started";
                return (
                  <Fragment key={o.id}>
                    <tr className="cursor-pointer hover:bg-[#f6f8fa]" onClick={() => setOpen(open === o.id ? null : o.id)}>
                      <td className="font-medium">{o.party}<div className="text-[11.5px] font-normal text-[var(--ink-3)]">{o.contact} · {c.salesperson}</div></td>
                      <td className="num whitespace-nowrap text-[12.5px]">{fmtDateLong(o.start)}</td>
                      {o.steps.map((s) => <td key={s.step.n}><Cell s={s} /></td>)}
                      <td><Badge tone={stTone[o.status]}>{o.status}</Badge><div className="mt-0.5 text-[11px] text-[var(--ink-3)]">Step {o.stepsDone} of {journey.length}</div></td>
                      <td className="r whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {live && o.stepsDone < journey.length && <button className="btn btn-sm" disabled={!canAct} onClick={() => sendNext(o.id)} title={canAct ? undefined : "Switch to a sales or management role"}><Send size={12} /> Send next</button>}
                        {live && <button className="btn btn-sm ml-1" disabled={!canAct} onClick={() => stop(o.id)}><Pause size={12} /> Stop</button>}
                        {o.status === "Stopped" && <button className="btn btn-sm" disabled={!canAct} onClick={() => resume(o.id)}><Play size={12} /> Resume</button>}
                      </td>
                    </tr>
                    {open === o.id && (
                      <tr><td colSpan={9} className="bg-[#f6f8fa] !p-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div><h4 className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Contact</h4><p className="text-[13px]">{o.contact} · <span className="num">{o.phone}</span></p>
                            <h4 className="mb-1.5 mt-3 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Touch log</h4>
                            <ul className="space-y-1 text-[12.5px]">{o.steps.filter((s) => s.at).length === 0 && <li className="text-[var(--ink-3)]">No touch sent yet.</li>}{o.steps.filter((s) => s.at).map((s) => <li key={s.step.n}><strong>{s.step.label.split("·")[0]}</strong> · {time(s.at!)} · {s.status}{s.sentiment ? ` · sentiment ${s.sentiment.toLowerCase()}` : ""}{s.note ? ` · “${s.note}”` : ""}</li>)}</ul></div>
                          <div><h4 className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Customer response</h4>
                            {o.responded ? <p className="rounded-[4px] border border-[var(--line)] bg-white p-3 text-[13px]">“{o.responseText}”<span className="mt-1 block text-[11.5px] text-[var(--ink-3)]">Received via {o.responseChannel ?? "WhatsApp"} · salesperson {c.salesperson} notified</span></p> : <p className="text-[13px] text-[var(--ink-3)]">No reply yet.</p>}
                            <h4 className="mb-1.5 mt-3 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">History</h4>
                            <ul className="space-y-1 text-[12.5px]">{c.history.slice(0, 4).map((h, i) => <li key={i}><span className="num text-[var(--ink-3)]">{h.at}</span> · {h.text}</li>)}</ul></div>
                        </div>
                      </td></tr>
                    )}
                  </Fragment>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-[var(--ink-3)]">No customers match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
