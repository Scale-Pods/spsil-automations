import { dayDiff, monthLabel, plus } from "./history";

export type Gran = "day" | "week" | "month";
export const granFor = (days: number): Gran => (days <= 35 ? "day" : days <= 140 ? "week" : "month");

const fmtD = (s: string) => new Date(s + "T00:00:00Z").toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "UTC" });

/** Sum rows into day / week / month buckets across [from, to]; empty buckets are kept so the x-axis is continuous. */
export function bucketize<T, A extends Record<string, number>>(rows: T[], dateOf: (r: T) => string, from: string, to: string, zero: () => A, add: (a: A, r: T) => void) {
  const g = granFor(dayDiff(from, to) + 1);
  const keyOf = (d: string) => (g === "day" ? d : g === "week" ? plus(from, Math.floor(dayDiff(from, d) / 7) * 7) : d.slice(0, 7));
  const map = new Map<string, A & { key: string; label: string }>();
  const mk = (k: string) => ({ ...zero(), key: k, label: g === "month" ? monthLabel(k) : fmtD(k) });
  if (g === "day") for (let d = from; d <= to; d = plus(d, 1)) map.set(d, mk(d));
  else if (g === "week") for (let d = from; d <= to; d = plus(d, 7)) map.set(d, mk(d));
  else for (let d = from.slice(0, 7); d <= to.slice(0, 7); d = plus(d + "-01", 32).slice(0, 7)) map.set(d, mk(d));
  rows.forEach((r) => { const d = dateOf(r); if (d < from || d > to) return; const b = map.get(keyOf(d)); if (b) add(b, r); });
  return { buckets: [...map.values()], gran: g };
}

export const sum = <T,>(rows: T[], f: (r: T) => number) => rows.reduce((a, r) => a + f(r), 0);
export const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0);
export const delta = (cur: number, prev: number) => (prev ? ((cur - prev) / prev) * 100 : 0);
