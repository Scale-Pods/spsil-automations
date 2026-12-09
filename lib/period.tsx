"use client";
/** Global reporting period. Every period-aware page filters its rows with `from`/`to`. */
import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { END, START, dayDiff, plus } from "./history";

export type Preset = "yesterday" | "7d" | "30d" | "mtd" | "lastm" | "qtd" | "fytd" | "custom";
export const presetLabels: Record<Preset, string> = {
  yesterday: "Last day", "7d": "Last 7 days", "30d": "Last 30 days", mtd: "This month", lastm: "Last month", qtd: "This quarter", fytd: "FY 2026-27 to date", custom: "Custom range",
};

function resolve(p: Preset, c: { from: string; to: string }) {
  const mStart = END.slice(0, 8) + "01";
  switch (p) {
    case "yesterday": return { from: END, to: END };
    case "7d": return { from: plus(END, -6), to: END };
    case "30d": return { from: plus(END, -29), to: END };
    case "mtd": return { from: mStart, to: END };
    case "lastm": { const e = plus(mStart, -1); return { from: e.slice(0, 8) + "01", to: e }; }
    case "qtd": return { from: "2026-10-01", to: END };
    case "fytd": return { from: START, to: END };
    default: return c;
  }
}

interface Ctx {
  preset: Preset;
  setPreset: (p: Preset) => void;
  from: string;
  to: string;
  setCustom: (from: string, to: string) => void;
  days: number;
  prevFrom: string;
  prevTo: string;
  label: string;
}
const C = createContext<Ctx | null>(null);

const fmt = (s: string) => new Date(s + "T00:00:00Z").toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "UTC" });
export const fmtRange = (from: string, to: string) => (from === to ? `${fmt(from)} ${to.slice(0, 4)}` : `${fmt(from)} – ${fmt(to)} ${to.slice(0, 4)}`);

export function PeriodProvider({ children }: { children: ReactNode }) {
  const [preset, setPreset] = useState<Preset>("30d");
  const [custom, setC] = useState({ from: "2026-11-01", to: "2026-11-30" });
  const v = useMemo<Ctx>(() => {
    const { from, to } = resolve(preset, custom);
    const days = dayDiff(from, to) + 1;
    return {
      preset, setPreset, from, to, days, prevFrom: plus(from, -days), prevTo: plus(from, -1),
      setCustom: (f, t) => { const lo = f < START ? START : f, hi = t > END ? END : t; setC({ from: lo <= hi ? lo : hi, to: hi }); setPreset("custom"); },
      label: fmtRange(from, to),
    };
  }, [preset, custom]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
export function usePeriod() {
  const c = useContext(C);
  if (!c) throw new Error("usePeriod outside PeriodProvider");
  return c;
}
