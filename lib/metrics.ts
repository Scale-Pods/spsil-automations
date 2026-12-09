// Period-aware aggregations used by dashboards and pages. All pure; replace the sources with queries later.
import { capacities, materials, products } from "./data";
import { dayDiff, daysInMonth, inRange, monthFactor, monthIdx, orders, poHistory, prodDaily, stockHistory, tickets, eachDay, customers } from "./history";
import { sum } from "./agg";

export function prodStats(from: string, to: string) {
  const rows = prodDaily.filter((d) => inRange(d.date, from, to));
  const tmt = sum(rows, (d) => d.tmt), billet = sum(rows, (d) => d.billet), dri = sum(rows, (d) => d.dri);
  const pTmt = sum(rows, (d) => d.planTmt), pBillet = sum(rows, (d) => d.planBillet), pDri = sum(rows, (d) => d.planDri);
  const down = sum(rows, (d) => d.downMin);
  return { rows, tmt, billet, dri, pTmt, pBillet, pDri, achTmt: pTmt ? (tmt / pTmt) * 100 : 0, achBillet: pBillet ? (billet / pBillet) * 100 : 0, achDri: pDri ? (dri / pDri) * 100 : 0, downHours: down / 60, days: rows.length };
}

/** Sales target (MT) pro-rated to the days selected; split per product. */
export function salesTarget(from: string, to: string) {
  const byProduct: Record<string, number> = { tmt: 0, billet: 0, dri: 0, wire: 0 };
  eachDay(from, to).forEach((d) => { const m = monthIdx(d); if (m < 0) return; products.forEach((p) => { byProduct[p.id] += (p.target * monthFactor[m]) / daysInMonth(d); }); });
  return { byProduct, total: Object.values(byProduct).reduce((a, b) => a + b, 0) };
}
const pkey = (p: string) => (p === "TMT" ? "tmt" : p === "Billets" ? "billet" : p === "Sponge iron" ? "dri" : "wire");
export function salesStats(from: string, to: string, owner?: string) {
  const rows = orders.filter((o) => inRange(o.date, from, to) && (!owner || o.salesperson === owner));
  const mt = sum(rows, (o) => o.qty), value = sum(rows, (o) => o.value);
  const byProduct: Record<string, number> = { tmt: 0, billet: 0, dri: 0, wire: 0 };
  rows.forEach((o) => (byProduct[pkey(o.product)] += o.qty));
  let tgt = salesTarget(from, to).total;
  if (owner) tgt *= customers.filter((c) => c.salesperson === owner).reduce((a, c) => a + c.monthlyMt, 0) / customers.reduce((a, c) => a + c.monthlyMt, 0);
  return { rows, mt, value, byProduct, target: tgt, ach: tgt ? (mt / tgt) * 100 : 0, avgRate: mt ? value / mt : 0, orders: rows.length, customers: new Set(rows.map((o) => o.customerId)).size };
}

export function weighStats(from: string, to: string, tol: number) {
  const rows = tickets.filter((t) => inRange(t.date, from, to));
  const alerts = rows.filter((t) => Math.abs(t.variancePct) > tol);
  const open = rows.filter((t) => t.state === "Variance alert");
  const varMt = sum(alerts, (t) => Math.abs(t.netMt - t.expectedMt));
  return { rows, alerts, open, varMt, matched: rows.length - alerts.length, inbound: rows.filter((t) => t.direction === "Inbound").length, outbound: rows.filter((t) => t.direction === "Outbound").length, netIn: sum(rows.filter((t) => t.direction === "Inbound"), (t) => t.netMt), netOut: sum(rows.filter((t) => t.direction === "Outbound"), (t) => t.netMt) };
}

export function poStats(from: string, to: string) {
  const rows = poHistory.filter((p) => inRange(p.orderedOn, from, to));
  const late = rows.filter((p) => p.status === "Received late");
  return { rows, spend: sum(rows, (p) => p.value), onTime: rows.length ? ((rows.length - late.length) / rows.length) * 100 : 0, late: late.length, count: rows.length };
}

export function stockWindow(id: string, from: string, to: string) {
  return stockHistory[id].filter((d) => inRange(d.date, from, to));
}
export const capUtil = (tmtMt: number, days: number) => (tmtMt / (capacities.rollingMill / 31 * Math.max(1, days))) * 100;
export const matName = (id: string) => materials.find((m) => m.id === id)?.name ?? id;
export const periodLen = (from: string, to: string) => dayDiff(from, to) + 1;
export const crore = (n: number) => `₹${(n / 1e7).toFixed(2)} cr`;
export const lakh = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} cr` : `₹${(n / 1e5).toFixed(1)} L`);
