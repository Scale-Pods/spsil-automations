// Demo "as of" date. Fixed so that the dummy data stays internally consistent.
export const TODAY = new Date("2026-12-09T06:00:00+05:30");
export const DAYS_IN_MONTH = 31;
export const DAYS_ELAPSED = 8; // 1–8 Dec complete
export const DAYS_REMAINING = DAYS_IN_MONTH - DAYS_ELAPSED;

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const num1 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });

export const fmtInt = (n: number) => inr.format(Math.round(n));
export const fmtNum = (n: number, d = 1) =>
  d === 1 ? num1.format(n) : new Intl.NumberFormat("en-IN", { maximumFractionDigits: d }).format(n);
export const fmtINR = (n: number) => (n < 0 ? "-₹" : "₹") + inr.format(Math.abs(Math.round(n)));
export const fmtPct = (n: number, d = 0) => `${n.toFixed(d)}%`;

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const fmtDate = (d: Date | string) => {
  const x = typeof d === "string" ? new Date(d) : d;
  return x.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};
export const fmtDateLong = (d: Date | string) => {
  const x = typeof d === "string" ? new Date(d) : d;
  return x.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
export const toISO = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);
