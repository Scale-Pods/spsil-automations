import type {
  CoverageAlert, EmployeeKra, Material, Norms, ProcurementAction, PurchaseOrder, Severity, WeighRecord,
} from "./types";
import { DAYS_ELAPSED, DAYS_IN_MONTH, DAYS_REMAINING, TODAY, addDays, daysBetween, fmtDate, toISO } from "./format";
import { capacities, dailyActuals, materials, products, purchaseOrders } from "./data";

// ---------------------------------------------------------------- production cascade
export interface Cascade {
  tmt: number;
  rollingMill: number;
  billetForRolling: number;
  billetTotal: number;
  sms: number;
  driForSteel: number;
  driTotal: number;
}

export function cascade(targets: Record<string, number>, n: Norms): Cascade {
  const tmt = targets.tmt ?? 0;
  const billetForRolling = tmt / n.rollingYield;
  const billetTotal = billetForRolling + (targets.billet ?? 0);
  const sms = billetTotal / n.smsYield;
  const driForSteel = sms * n.driPerSteel;
  const driTotal = driForSteel + (targets.dri ?? 0);
  return { tmt, rollingMill: tmt, billetForRolling, billetTotal, sms, driForSteel, driTotal };
}

export const monthTargets = Object.fromEntries(products.map((p) => [p.id, p.target]));

export function progress(targets: Record<string, number>, n: Norms) {
  const c = cascade(targets, n);
  const sum = (k: "tmt" | "billet" | "dri") => dailyActuals.reduce((a, x) => a + x[k], 0);
  const rows = [
    { stage: "TMT (rolling mill)", plan: c.tmt, actual: sum("tmt"), cap: capacities.rollingMill, key: "tmt" as const },
    { stage: "Billets (SMS output)", plan: c.billetTotal, actual: sum("billet"), cap: capacities.sms * n.smsYield, key: "billet" as const },
    { stage: "Sponge iron / DRI", plan: c.driTotal, actual: sum("dri"), cap: capacities.dri, key: "dri" as const },
  ].map((r) => {
    const proRata = (r.plan * DAYS_ELAPSED) / DAYS_IN_MONTH;
    return {
      ...r,
      proRata,
      achievement: (r.actual / proRata) * 100,
      gap: r.actual - proRata,
      capacityLoad: (r.plan / r.cap) * 100,
      forecast: (r.actual / DAYS_ELAPSED) * DAYS_IN_MONTH,
    };
  });
  return { c, rows };
}

export function weeklyPlan(monthPlan: number) {
  // Dec 2026: 1–6 (Tue–Sun partial week), 7–13, 14–20, 21–27, 28–31
  const weeks = [
    { label: "Wk 1 · 1–6 Dec", days: 6 },
    { label: "Wk 2 · 7–13 Dec", days: 7 },
    { label: "Wk 3 · 14–20 Dec", days: 7 },
    { label: "Wk 4 · 21–27 Dec", days: 7 },
    { label: "Wk 5 · 28–31 Dec", days: 4 },
  ];
  return weeks.map((w) => ({ ...w, plan: (monthPlan / DAYS_IN_MONTH) * w.days }));
}

// ---------------------------------------------------------------- materials
export interface MaterialRow extends Material {
  available: number;
  coverageDays: number;
  coverageEnd: string;
  plannedRequirement: number;
  openPoQty: number;
  nextPo?: PurchaseOrder;
  alert: CoverageAlert;
  recommendedQty: number;
  poDelayed: boolean;
  requiredBy: string;
}

export function materialRows(): MaterialRow[] {
  return materials.map((m) => {
    const available = m.stock - m.reserved;
    const coverageDays = available / m.dailyReq;
    const pos = purchaseOrders.filter((p) => p.materialId === m.id);
    const openPoQty = pos.reduce((a, p) => a + p.qty, 0);
    const nextPo = pos.sort((a, b) => a.expected.localeCompare(b.expected))[0];
    const coverageEnd = addDays(TODAY, Math.floor(coverageDays));
    const poDelayed = !!nextPo && new Date(nextPo.expected) > coverageEnd;
    let alert: CoverageAlert = "Normal";
    if (available < m.safety) alert = "Critical";
    else if (coverageDays < m.leadDays) alert = "Reorder";
    else if (coverageDays < m.leadDays * 1.5) alert = "Monitor";
    // order enough to cover lead time + 7 days buffer, net of anything already on order
    const recommendedQty = Math.max(0, Math.ceil((m.dailyReq * (m.leadDays + 7) + m.safety - available - (poDelayed ? 0 : openPoQty)) / 10) * 10);
    return {
      ...m, available, coverageDays, coverageEnd: toISO(coverageEnd), plannedRequirement: m.dailyReq * DAYS_REMAINING,
      openPoQty, nextPo, alert, recommendedQty, poDelayed,
      requiredBy: toISO(addDays(TODAY, Math.max(0, Math.floor(coverageDays - m.leadDays)))),
    };
  });
}

// ---------------------------------------------------------------- weighbridge
export function netOf(r: WeighRecord) {
  return r.grossMt != null && r.tareMt != null ? +(r.grossMt - r.tareMt).toFixed(2) : undefined;
}
export function varianceOf(r: WeighRecord) {
  const net = netOf(r);
  if (net == null) return undefined;
  return +(((net - r.expectedMt) / r.expectedMt) * 100).toFixed(2);
}
export type WeighState = "In progress" | "Matched" | "Variance alert" | "Cleared";
export function weighState(r: WeighRecord, tolerancePct: number): WeighState {
  const v = varianceOf(r);
  if (v == null || r.step < 5) return "In progress";
  if (Math.abs(v) <= tolerancePct) return "Matched";
  return r.cleared ? "Cleared" : "Variance alert";
}

// ---------------------------------------------------------------- exceptions
export interface ExceptionItem {
  id: string;
  type: string;
  severity: Severity;
  title: string;
  detail: string;
  href: string;
  owner: string;
}

export function buildExceptions(
  targets: Record<string, number>,
  norms: Norms,
  actions: ProcurementAction[],
  weigh: WeighRecord[],
  tolerance: number,
): ExceptionItem[] {
  const out: ExceptionItem[] = [];
  const { rows } = progress(targets, norms);
  rows.forEach((r) => {
    if (r.achievement < 95)
      out.push({
        id: `gap-${r.key}`, type: "Production gap", severity: r.achievement < 92 ? "High" : "Medium",
        title: `${r.stage}: ${r.achievement.toFixed(1)}% of pro-rata plan`,
        detail: `${Math.round(Math.abs(r.gap)).toLocaleString("en-IN")} MT behind plan after ${DAYS_ELAPSED} days`,
        href: "/ppc/planning", owner: "PPC / Production",
      });
    if (r.capacityLoad > 100)
      out.push({
        id: `cap-${r.key}`, type: "Capacity constraint", severity: "Medium",
        title: `${r.stage} requirement exceeds planned capacity`,
        detail: `Monthly plan loads ${r.capacityLoad.toFixed(0)}% of configured capacity`,
        href: "/ppc/planning", owner: "PPC / Production",
      });
  });
  materialRows().forEach((m) => {
    if (m.alert === "Critical" || m.alert === "Reorder")
      out.push({
        id: `mat-${m.id}`, type: "Material shortfall", severity: m.alert === "Critical" ? "Critical" : "High",
        title: `${m.name}: ${m.coverageDays.toFixed(1)} days cover (lead time ${m.leadDays} d)`,
        detail: m.alert === "Critical" ? "Available stock is below the approved safety stock level" : "Coverage is shorter than supplier lead time",
        href: "/ppc/materials", owner: "Procurement",
      });
    if (m.poDelayed && m.nextPo)
      out.push({
        id: `po-${m.nextPo.id}`, type: "Delayed PO", severity: "Medium",
        title: `${m.nextPo.id} (${m.name}) arrives ${fmtDate(m.nextPo.expected)}`,
        detail: `Stock cover ends ${fmtDate(m.coverageEnd)} — delivery lands after the requirement date`,
        href: "/ppc/materials", owner: "Procurement",
      });
  });
  actions
    .filter((a) => a.stage === "Recommendation prepared")
    .forEach((a) => {
      const m = materials.find((x) => x.id === a.materialId)!;
      out.push({
        id: `act-${a.id}`, type: "Approval pending", severity: "Medium",
        title: `Procurement action ${a.id} awaiting approval`,
        detail: `${m.name} purchase recommendation needs authorised approval`,
        href: "/ppc/materials", owner: "Authorised purchase staff",
      });
    });
  weigh.forEach((r) => {
    if (weighState(r, tolerance) === "Variance alert")
      out.push({
        id: `wb-${r.id}`, type: "Weighbridge variance", severity: "High",
        title: `${r.id} · ${r.vehicle}: ${varianceOf(r)! > 0 ? "+" : ""}${varianceOf(r)}% vs expected`,
        detail: `${r.material} · ${r.party} — must be cleared before vehicle exit`,
        href: "/ppc/weighbridge", owner: "Logistics / Stores",
      });
  });
  const order: Record<Severity, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  return out.sort((a, b) => order[a.severity] - order[b.severity]);
}

// ---------------------------------------------------------------- HR
export function achievement(k: EmployeeKra) {
  const pct = k.lowerIsBetter ? (k.target / k.actual) * 100 : (k.actual / k.target) * 100;
  return Math.min(120, pct);
}
export function hrStatus(pct: number): "Achieved" | "On Track" | "Review" | "At Risk" {
  if (pct >= 95) return "Achieved";
  if (pct >= 90) return "On Track";
  if (pct >= 80) return "Review";
  return "At Risk";
}
export function trendOf(t: number[]): "up" | "flat" | "down" {
  const d = t[t.length - 1] - t[t.length - 3];
  return d > 1.5 ? "up" : d < -1.5 ? "down" : "flat";
}

export { daysBetween };

// ---------------------------------------------------------------- capacity & utilities
export interface CapParams {
  furnacesAvailable: number;
  furnacesRunning: number;
  tonsPerHeat: number;
  cycleMin: number;
  hoursPerDay: number;
  mwPerFurnace: number;
  baseLoadMw: number;
  powerAvailMw: number;
  boilerTph: number;
  stagger: boolean;
}
export const defaultCap: CapParams = {
  furnacesAvailable: 4, furnacesRunning: 4, tonsPerHeat: 20, cycleMin: 68, hoursPerDay: 22,
  mwPerFurnace: 6.5, baseLoadMw: 20, powerAvailMw: 60, boilerTph: 60, stagger: false,
};
export type Feasibility = "Feasible" | "Constrained" | "Needs review";

export function capacityModel(p: CapParams, smsMonthly: number) {
  const reqDay = smsMonthly / DAYS_IN_MONTH;
  const heatsPerFurnace = (p.hoursPerDay * 60) / p.cycleMin;
  const capDay = p.furnacesRunning * heatsPerFurnace * p.tonsPerHeat;
  const loading = capDay > 0 ? (reqDay / capDay) * 100 : 999;
  const requiredHeats = reqDay / p.tonsPerHeat;
  const peakMw = p.baseLoadMw + p.furnacesRunning * p.mwPerFurnace * (p.stagger ? 0.92 : 1);
  const powerLoad = (peakMw / p.powerAvailMw) * 100;
  const steam = 26 + 4.2 * p.furnacesRunning;
  const steamLoad = (steam / p.boilerTph) * 100;
  const utility = Math.max(powerLoad, steamLoad);
  let feasibility: Feasibility = "Feasible";
  if (loading > 100 || utility > 100) feasibility = "Needs review";
  else if (loading > 85 || utility > 90) feasibility = "Constrained";
  return { reqDay, capDay, loading, requiredHeats, heatsAvailable: p.furnacesRunning * heatsPerFurnace, peakMw, powerLoad, steam, steamLoad, utility, feasibility };
}
