"use client";
import clsx from "clsx";
import { Info, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import type { ReactNode } from "react";

export type Tone = "neutral" | "brand" | "ok" | "warn" | "bad" | "amber";

const toneCls: Record<Tone, string> = {
  neutral: "bg-[#eef0f3] text-[#4a5663]",
  brand: "bg-[var(--brand-tint)] text-[var(--brand-ink)]",
  ok: "bg-[var(--ok-tint)] text-[var(--ok)]",
  warn: "bg-[var(--warn-tint)] text-[var(--warn)]",
  bad: "bg-[var(--bad-tint)] text-[var(--bad)]",
  amber: "bg-[var(--amber-tint)] text-[var(--amber-ink)]",
};
export const toneColor: Record<Tone, string> = {
  neutral: "#78828e", brand: "#064a82", ok: "#17794a", warn: "#b25e00", bad: "#b3261e", amber: "#f5a800",
};

export function Badge({ tone = "neutral", children, dot = true, wrap }: { tone?: Tone; children: ReactNode; dot?: boolean; wrap?: boolean }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-[3px] px-1.5 py-[2px] text-[11.5px] font-semibold leading-4", wrap ? "max-w-full" : "whitespace-nowrap", toneCls[tone])}>
      {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: toneColor[tone] }} />}
      {children}
    </span>
  );
}

export const sevTone = (s: string): Tone =>
  ({ Critical: "bad", High: "bad", Medium: "warn", Low: "neutral", Normal: "ok", Monitor: "amber", Reorder: "warn",
     Feasible: "ok", Constrained: "warn", "Needs review": "bad", MATCH: "ok", REVIEW: "warn", CRITICAL: "bad",
     Achieved: "ok", "On Track": "brand", Review: "warn", "At Risk": "bad", Matched: "ok", "Variance alert": "bad",
     Cleared: "brand", "In progress": "neutral", Approved: "ok", Rejected: "bad", Delayed: "bad", "On time": "ok",
     "Awaiting approval": "warn", Validated: "ok", Received: "ok", "Partially received": "amber", Requested: "brand",
     "Not requested": "neutral" } as Record<string, Tone>)[s] ?? "neutral";

export function StatusBadge({ s }: { s: string }) {
  return <Badge tone={sevTone(s)}>{s}</Badge>;
}

export function Panel({
  title, sub, actions, children, flush, className, tag,
}: { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; flush?: boolean; className?: string; tag?: ReactNode }) {
  return (
    <section className={clsx("min-w-0 rounded-[6px] border border-[var(--line)] bg-white", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-[var(--line-soft)] px-4 py-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold text-[var(--ink)]">{title}{tag}</h2>
            {sub && <p className="mt-0.5 text-[12.5px] text-[var(--ink-3)]">{sub}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={clsx(flush ? "overflow-x-auto" : "p-4")}>{children}</div>
    </section>
  );
}

export function Sample({ children = "Sample data" }: { children?: ReactNode }) {
  return (
    <span className="rounded-[3px] border border-dashed border-[#d3a72f] bg-[var(--amber-tint)] px-1.5 py-[1px] text-[10.5px] font-semibold uppercase tracking-wide text-[var(--amber-ink)]">
      {children}
    </span>
  );
}

export function PageHeader({ eyebrow, title, lede, actions }: { eyebrow: string; title: string; lede?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <div className="mb-1 flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[var(--brand)]">
          <span className="h-[3px] w-5 bg-[var(--amber)]" />
          {eyebrow}
        </div>
        <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.015em] text-[var(--ink)]">{title}</h1>
        {lede && <p className="mt-1.5 text-[14px] text-[var(--ink-2)]">{lede}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({
  label, value, unit, sub, tone = "neutral", children,
}: { label: string; value: ReactNode; unit?: string; sub?: ReactNode; tone?: Tone; children?: ReactNode }) {
  return (
    <div className="rounded-[6px] border border-[var(--line)] bg-white p-4">
      <div className="text-[12px] font-medium text-[var(--ink-3)]">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className="num text-[26px] font-semibold leading-none text-[var(--ink)]" style={tone !== "neutral" ? { color: toneColor[tone] } : undefined}>
          {value}
        </span>
        {unit && <span className="text-[12px] text-[var(--ink-3)]">{unit}</span>}
      </div>
      {sub && <div className="mt-2 text-[12px] text-[var(--ink-2)]">{sub}</div>}
      {children}
    </div>
  );
}

export function Bar({ value, tone = "brand", max = 100, height = 8, mark }: { value: number; tone?: Tone; max?: number; height?: number; mark?: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="relative w-full rounded-[2px] bg-[#e8ebef]" style={{ height }}>
      <div className="h-full rounded-[2px]" style={{ width: `${pct}%`, background: toneColor[tone] }} />
      {mark != null && <div className="absolute top-[-2px] h-[calc(100%+4px)] w-[2px] bg-[var(--ink)]" style={{ left: `${Math.min(100, (mark / max) * 100)}%` }} />}
    </div>
  );
}

export function Callout({ kind = "note", children, title }: { kind?: "note" | "warn"; children: ReactNode; title?: string }) {
  const warn = kind === "warn";
  const Icon = warn ? TriangleAlert : Info;
  return (
    <div
      className={clsx("flex gap-2.5 rounded-[4px] border px-3 py-2.5 text-[13px] leading-snug", warn ? "border-[#ecd079] bg-[#fdf6dc] text-[#5c4300]" : "border-[#cfd9e6] bg-[var(--brand-wash)] text-[var(--ink-2)]")}
      role="note"
    >
      <Icon size={16} className={clsx("mt-[1px] shrink-0", warn ? "text-[#a87500]" : "text-[var(--brand)]")} />
      <div>
        {title && <strong className="mr-1 text-[var(--ink)]">{title}</strong>}
        {children}
      </div>
    </div>
  );
}

export function Chevrons({ steps, active }: { steps: string[]; active?: number }) {
  return (
    <ol className="flex flex-wrap gap-y-2">
      {steps.map((s, i) => {
        const done = active != null && i < active;
        const cur = active === i;
        return (
          <li key={s} className={clsx("chev -ml-[6px] first:ml-0 flex min-h-[42px] min-w-[140px] flex-1 items-center gap-2 py-2 pl-5 pr-5 text-[12.5px] font-medium",
            cur ? "bg-[var(--brand)] text-white" : done ? "bg-[var(--brand-tint)] text-[var(--brand-ink)]" : "bg-[#eceff3] text-[var(--ink-2)]")}>
            <span className="num text-[11px] opacity-70">{String(i + 1).padStart(2, "0")}</span>
            {s}
          </li>
        );
      })}
    </ol>
  );
}

export function NumberedSteps({ steps, cols = 3 }: { steps: { t: string; d?: string }[]; cols?: 2 | 3 | 4 }) {
  return (
    <ol className={clsx("grid gap-x-6 gap-y-5", cols === 2 ? "sm:grid-cols-2" : cols === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3")}>
      {steps.map((s, i) => (
        <li key={s.t} className="border-t-2 border-[var(--brand)] pt-2">
          <div className="num text-[11.5px] text-[var(--ink-3)]">{String(i + 1).padStart(2, "0")}</div>
          <div className="text-[13.5px] font-semibold text-[var(--ink)]">{s.t}</div>
          {s.d && <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">{s.d}</p>}
        </li>
      ))}
    </ol>
  );
}

export function Bullets({ items, cols }: { items: ReactNode[]; cols?: boolean }) {
  return (
    <ul className={clsx("space-y-1.5 text-[13px] text-[var(--ink-2)]", cols && "sm:columns-2")}>
      {items.map((t, i) => (
        <li key={i} className="flex gap-2 break-inside-avoid">
          <span className="mt-[7px] h-[5px] w-[5px] shrink-0 bg-[var(--amber)]" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-[var(--line)] whitespace-nowrap">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={clsx("-mb-px border-b-2 px-3 py-2 text-[13px] font-medium", value === t.id ? "border-[var(--amber)] text-[var(--ink)]" : "border-transparent text-[var(--ink-3)] hover:text-[var(--ink)]")}
        >
          {t.label}
          {t.count != null && <span className="num ml-1.5 rounded-[3px] bg-[#eef0f3] px-1 text-[11px] text-[var(--ink-2)]">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0a2540]/40 p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={clsx("rise mt-10 w-full rounded-[6px] border border-[var(--line)] bg-white shadow-[0_12px_40px_rgba(10,37,64,.2)]", wide ? "max-w-3xl" : "max-w-lg")}>
        <div className="flex items-center justify-between border-b border-[var(--line-soft)] px-4 py-3">
          <h3 className="text-[15px] font-semibold">{title}</h3>
          <button className="rounded p-1 text-[var(--ink-3)] hover:bg-[#eef0f3]" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

export function Spark({ data, w = 84, h = 24, tone = "brand" }: { data: number[]; w?: number; h?: number; tone?: Tone }) {
  const min = Math.min(...data), max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * (w - 2) + 1},${h - 2 - ((v - min) / (max - min || 1)) * (h - 4)}`).join(" ");
  const last = pts.split(" ").pop()!.split(",");
  return (
    <svg width={w} height={h} aria-hidden>
      <polyline points={pts} fill="none" stroke={toneColor[tone]} strokeWidth={1.6} strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={2.2} fill={toneColor[tone]} />
    </svg>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block text-[12px] font-medium text-[var(--ink-2)]">
      {label}
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-[11.5px] font-normal text-[var(--ink-3)]">{hint}</span>}
    </label>
  );
}

/** Clickable KPI tile: shows value, change vs previous period and links to the detail page. */
export function Kpi({ label, value, unit, sub, tone = "neutral", href, delta, goodUp = true }: {
  label: string; value: ReactNode; unit?: string; sub?: ReactNode; tone?: Tone; href?: string; delta?: number; goodUp?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="text-[12px] font-medium text-[var(--ink-3)]">{label}</div>
        {delta != null && Number.isFinite(delta) && (
          <span className={clsx("num rounded-[3px] px-1 text-[11px] font-semibold", Math.abs(delta) < 0.5 ? "bg-[#eef0f3] text-[var(--ink-3)]" : (delta > 0) === goodUp ? "bg-[var(--ok-tint)] text-[var(--ok)]" : "bg-[var(--bad-tint)] text-[var(--bad)]")}>
            {delta > 0 ? "▲" : delta < 0 ? "▼" : "•"} {Math.abs(delta).toFixed(1)}%
          </span>
        )}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className="num text-[26px] font-semibold leading-none text-[var(--ink)]" style={tone !== "neutral" ? { color: toneColor[tone] } : undefined}>{value}</span>
        {unit && <span className="text-[12px] text-[var(--ink-3)]">{unit}</span>}
      </div>
      {sub && <div className="mt-2 text-[12px] text-[var(--ink-2)]">{sub}</div>}
    </>
  );
  const cls = "block rounded-[6px] border border-[var(--line)] bg-white p-4";
  return href ? <Link href={href} className={clsx(cls, "transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand-wash)]")}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Collapsed reference text ("How this is calculated"), so working screens stay uncluttered. */
export function Explainer({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group rounded-[6px] border border-[var(--line)] bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"><Info size={14} className="text-[var(--brand)]" />{title}<span className="ml-auto text-[11px] text-[var(--ink-3)] group-open:hidden">Show</span></summary>
      <div className="border-t border-[var(--line-soft)] p-4">{children}</div>
    </details>
  );
}
