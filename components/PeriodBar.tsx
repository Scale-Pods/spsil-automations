"use client";
import { CalendarDays } from "lucide-react";
import { DateField, Select } from "./fields";
import { presetLabels, usePeriod, type Preset } from "@/lib/period";
import { END, START } from "@/lib/history";

export function PeriodBar({ note }: { note?: string }) {
  const p = usePeriod();
  return (
    <div className="sticky top-[52px] z-20 -mx-4 mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--line)] bg-[#f6f8fa]/95 px-4 py-2 backdrop-blur lg:-mx-8 lg:px-8">
      <span className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-3)]"><CalendarDays size={14} /> Period</span>
      <Select className="field !h-[32px] !text-[12.5px]" value={p.preset} onChange={(e) => p.setPreset(e.target.value as Preset)} aria-label="Reporting period">
        {(Object.keys(presetLabels) as Preset[]).map((k) => <option key={k} value={k}>{presetLabels[k]}</option>)}
      </Select>
      {p.preset === "custom" && (
        <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-3)]">
          <DateField className="!h-[32px] w-[140px]" value={p.from} min={START} max={p.to} onChange={(v) => p.setCustom(v, p.to)} aria-label="From date" />
          to
          <DateField className="!h-[32px] w-[140px]" value={p.to} min={p.from} max={END} onChange={(v) => p.setCustom(p.from, v)} aria-label="To date" />
        </div>
      )}
      <span className="num text-[12.5px] font-medium text-[var(--ink)]">{p.label}</span>
      <span className="text-[12px] text-[var(--ink-3)]">· {p.days} day{p.days === 1 ? "" : "s"}</span>
      {note && <span className="ml-auto text-[12px] text-[var(--ink-3)]">{note}</span>}
    </div>
  );
}
