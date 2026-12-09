// Employee master (Keka feed in production) and monthly KPI achievement, Apr–Dec 2026. Dummy data.
import { employees as seedEmployees } from "./data";
import { dayDiff, plus } from "./history";
import type { Employee, EmployeeKra } from "./types";

type KraT = [kra: string, kpi: string, unit: string, target: number, lowerIsBetter?: boolean];
const T: Record<string, KraT[]> = {
  Production: [["Production", "Planned vs actual output", "%", 100], ["Production", "Material consumption performance", "%", 100], ["Production", "Production variance (MT/day)", "MT", 40, true]],
  "Rolling Mill": [["Production", "Production target achievement", "%", 100], ["Production", "Rolling yield", "%", 95.5]],
  "DRI Plant": [["Production", "Planned vs actual output", "%", 100], ["Production", "Material consumption performance", "%", 100]],
  Procurement: [["Procurement", "PO turnaround (days)", "days", 2.5, true], ["Procurement", "Delivery within required timeline", "%", 95], ["Procurement", "Material availability against requirement", "%", 100]],
  Stores: [["Stores", "GRN posting within 4 hrs", "%", 98], ["Stores", "Stock accuracy", "%", 99]],
  Logistics: [["Logistics", "On-time dispatch", "%", 96], ["Logistics", "Weighbridge variance closures", "%", 100]],
  Sales: [["Sales", "Sales target achievement", "%", 100], ["Sales", "Order fulfilment", "%", 98], ["Sales", "Customer order performance", "%", 100]],
};
const more: [string, string, string, string, string, number, string[]][] = [
  ["SP-1120", "Vikas Trivedi", "Production", "Shift Superintendent – SMS", "GM – Production", 0.97, []],
  ["SP-1131", "Harish Pandya", "Production", "Shift Superintendent – DRI", "GM – Production", 0.93, ["Review kiln temperature log"]],
  ["SP-1144", "Mohit Chauhan", "Production", "Melting Shop Engineer", "GM – Production", 0.89, ["Explain consumption variance 24 Nov"]],
  ["SP-1150", "Ritu Saxena", "Production", "Process Engineer", "GM – Production", 0.99, []],
  ["SP-1092", "Deepak Solanki", "Rolling Mill", "Mill Shift In-charge", "Rolling Mill Head", 0.96, []],
  ["SP-1097", "Farhan Sheikh", "Rolling Mill", "Rolling Mill Operator Lead", "Rolling Mill Head", 0.91, ["Roll change timing review"]],
  ["SP-1101", "Gaurav Tiwari", "Rolling Mill", "Quality Engineer", "Rolling Mill Head", 0.98, []],
  ["SP-1136", "Lalit Jadeja", "DRI Plant", "Kiln Operations Lead", "DRI Plant Head", 0.95, []],
  ["SP-1139", "Nilesh Parmar", "DRI Plant", "DRI Shift In-charge", "DRI Plant Head", 0.88, ["Coal feed interruption report"]],
  ["SP-1142", "Amit Rathod", "DRI Plant", "Process Technician", "DRI Plant Head", 0.94, []],
  ["SP-1071", "Kavita Menon", "Procurement", "Purchase Executive – Consumables", "Head – Procurement", 0.97, []],
  ["SP-1076", "Jignesh Dave", "Procurement", "Vendor Development Officer", "Head – Procurement", 0.92, ["Qualify 2 new dolomite vendors"]],
  ["SP-1174", "Hetal Shah", "Stores", "Stores Executive", "Head – Stores", 0.97, []],
  ["SP-1179", "Bharat Gohil", "Stores", "Inventory Controller", "Head – Stores", 0.9, ["Cycle count – refractories"]],
  ["SP-1238", "Salim Memon", "Logistics", "Gate & Weighbridge Supervisor", "Head – Logistics", 0.92, ["Close 3 variance alerts"]],
  ["SP-1243", "Rahul Chaudhary", "Logistics", "Transport Coordinator", "Head – Logistics", 0.86, ["Escalate 2 delayed dispatches"]],
  ["SP-1262", "Sneha Kulkarni", "Sales", "Sales Executive – West", "CMO", 0.95, []],
  ["SP-1266", "Vivek Agarwal", "Sales", "Sales Executive – North", "CMO", 0.9, ["Follow up 4 overdue reorders"]],
];

function trend(level: number, seed: number): number[] {
  // six monthly achievement values (Jul..Dec) ending at `level`
  return Array.from({ length: 6 }, (_, i) => Math.round((level * 100 + (5 - i) * (seed % 2 ? -0.9 : 0.8) + Math.sin(seed + i) * 1.4) * 10) / 10);
}
const actualFrom = (t: number, pct: number, lower?: boolean) => +(lower ? t / (pct / 100) : (t * pct) / 100).toFixed(t < 10 ? 2 : 1);

export const employees: Employee[] = [
  ...seedEmployees,
  ...more.map(([id, name, dept, role, manager, level, pending], n): Employee => ({
    id, name, dept, role, manager, pending,
    kras: T[dept].map(([kra, kpi, unit, target, lower], k): EmployeeKra => {
      const tr = trend(level + (k - 1) * 0.012, n * 3 + k);
      return { kra, kpi, unit, target, lowerIsBetter: lower, trend: tr, actual: actualFrom(target, tr[5], lower) };
    }),
  })),
];

export const departments = ["Production", "Rolling Mill", "DRI Plant", "Procurement", "Stores", "Logistics", "Sales"];

/** Achievement % of one KPI in a given month index (0 = Apr .. 8 = Dec). */
export function kraPct(k: EmployeeKra, mi: number): number {
  const t = k.trend;
  if (mi >= 3) return t[mi - 3];
  return +(t[0] - (3 - mi) * 1.1).toFixed(1);
}
export function kraActual(k: EmployeeKra, mi: number): number {
  return mi === 8 ? k.actual : actualFrom(k.target, kraPct(k, mi), k.lowerIsBetter);
}
/** Month indexes (Apr..Dec) touched by the period. */
export function monthsIn(from: string, to: string): number[] {
  const a = Math.max(0, Number(from.slice(5, 7)) - 4), b = Math.min(8, Number(to.slice(5, 7)) - 4);
  return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
}
export function empScore(e: Employee, months: number[]): number {
  const v = e.kras.flatMap((k) => months.map((m) => Math.min(110, kraPct(k, m))));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}
export function kpiRange(k: EmployeeKra, months: number[]) {
  const pcts = months.map((m) => Math.min(110, kraPct(k, m)));
  const pct = pcts.reduce((a, b) => a + b, 0) / (pcts.length || 1);
  const actual = months.reduce((a, m) => a + kraActual(k, m), 0) / (months.length || 1);
  return { pct, actual };
}
export const status = (p: number): "Achieved" | "On Track" | "Review" | "At Risk" => (p >= 95 ? "Achieved" : p >= 90 ? "On Track" : p >= 80 ? "Review" : "At Risk");
export const monthName = (mi: number) => ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][mi];
export { dayDiff, plus };
