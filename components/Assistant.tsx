"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, MessageCircle, Sparkles, X } from "lucide-react";
import { answer, factSheet, suggestions, type Reply } from "@/lib/assistant";
import { useAuth } from "@/lib/auth";
import { usePeriod } from "@/lib/period";
import { useStore } from "@/lib/store";

interface Msg { from: "me" | "bot"; text: string; reply?: Reply }

export function Assistant() {
  const { user } = useAuth();
  const { role, exceptions } = useStore();
  const p = usePeriod();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const first = (user?.name ?? "").split(" ")[0];

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy, open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  const ask = async (q: string) => {
    const t = q.trim();
    if (!t || busy) return;
    const history = msgs.map((m) => ({ from: m.from, text: m.text }));
    setMsgs((m) => [...m, { from: "me", text: t }]);
    setText("");
    setBusy(true);
    const c = { role, name: user?.name ?? "", owner: user?.owner, dept: user?.dept, from: p.from, to: p.to, label: p.label, exceptions };
    const local = answer(t, c);
    let reply: Reply = local;
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: t, history, facts: factSheet(t, c) }) });
      if (res.ok) {
        const j = (await res.json()) as { text?: string };
        if (j.text) reply = { text: j.text.replace(/\*\*/g, ""), link: local.link };
      }
    } catch { /* offline or no key: the built-in answer stands */ }
    setMsgs((m) => [...m, { from: "bot", text: reply.text, reply }]);
    setBusy(false);
  };

  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} aria-label="Open assistant"
          className="fixed bottom-4 right-4 z-40 flex h-12 items-center gap-2 rounded-full bg-[var(--brand)] px-4 text-[13.5px] font-semibold text-white shadow-lg hover:brightness-110 sm:bottom-6 sm:right-6">
          <MessageCircle size={18} /> <span className="hidden sm:inline">Ask assistant</span>
        </button>
      )}
      {open && (
        <section role="dialog" aria-label="Assistant" className="fixed inset-x-0 bottom-0 z-50 flex h-[78vh] flex-col overflow-hidden rounded-t-[10px] border border-[var(--line)] bg-white shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[600px] sm:max-h-[calc(100vh-48px)] sm:w-[400px] sm:rounded-[10px]">
          <header className="flex items-center gap-2 bg-[var(--navy)] px-4 py-3 text-white">
            <Sparkles size={16} className="text-[var(--amber)]" />
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold leading-tight">SPSIL Assistant</div>
              <div className="truncate text-[11.5px] text-white/65">Answers from your role&apos;s data · {p.label}</div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close assistant" className="rounded p-1.5 hover:bg-white/10"><X size={16} /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto bg-[var(--bg)] px-4 py-4" aria-live="polite">
            <Bubble bot>Hi {first || "there"} — ask me about your numbers or how any page works. I only use data your login can open.</Bubble>
            {msgs.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {suggestions[role].map((s) => <button key={s} onClick={() => ask(s)} className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-left text-[12.5px] text-[var(--ink-2)] hover:border-[var(--brand)] hover:text-[var(--brand)]">{s}</button>)}
              </div>
            )}
            {msgs.map((m, i) => m.from === "me" ? <Bubble key={i}>{m.text}</Bubble> : (
              <Bubble key={i} bot>
                <Lines text={m.reply?.text ?? ""} />
                {m.reply?.bullets && <ul className="mt-2 list-disc space-y-1 pl-4">{m.reply.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}
                {m.reply?.link && <Link href={m.reply.link.href} onClick={() => setOpen(false)} className="mt-2 inline-block text-[12.5px] font-semibold text-[var(--brand)] underline">{m.reply.link.label} →</Link>}
              </Bubble>
            ))}
            {busy && <Bubble bot><span className="inline-flex gap-1"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--ink-3)]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--ink-3)] [animation-delay:120ms]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--ink-3)] [animation-delay:240ms]" /></span></Bubble>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex items-center gap-2 border-t border-[var(--line)] bg-white p-3">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about production, stock, sales, KPIs…" aria-label="Your question" className="field h-10 min-w-0 flex-1 !text-[14px]" />
            <button type="submit" disabled={!text.trim() || busy} aria-label="Send" className="flex h-10 w-10 items-center justify-center rounded bg-[var(--brand)] text-white disabled:opacity-40"><ArrowUp size={18} /></button>
          </form>
        </section>
      )}
    </>
  );
}

function Bubble({ bot, children }: { bot?: boolean; children: React.ReactNode }) {
  return (
    <div className={bot ? "flex justify-start" : "flex justify-end"}>
      <div className={bot ? "max-w-[88%] rounded-[10px] rounded-bl-[2px] border border-[var(--line)] bg-white px-3 py-2.5 text-[13.5px] leading-relaxed text-[var(--ink)]" : "max-w-[85%] rounded-[10px] rounded-br-[2px] bg-[var(--brand)] px-3 py-2 text-[13.5px] text-white"}>{children}</div>
    </div>
  );
}

function Lines({ text }: { text: string }) {
  const lines = text.split("\n").filter((l) => l.trim());
  return (
    <div className="space-y-1.5">
      {lines.map((l, i) => /^\s*[-•]\s+/.test(l)
        ? <div key={i} className="flex gap-2 pl-1"><span aria-hidden>•</span><span>{l.replace(/^\s*[-•]\s+/, "")}</span></div>
        : <p key={i}>{l}</p>)}
    </div>
  );
}
