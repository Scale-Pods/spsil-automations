// -----------------------------------------------------------------------------
// Generated operating history, Apr–Dec 2026 (FY 2026-27 to date). All figures are dummy data,
// produced deterministically so every reload shows the same numbers. Each export maps 1:1 to
// a future Supabase table (production_daily, orders, customers, leads, weigh_tickets, ...).
// -----------------------------------------------------------------------------
import { cascade } from "./calc";
import { crrSeed, dailyActuals, defaultNorms, materials, products, vendorShortlist } from "./data";
import type { WeighRecord } from "./types";

export const START = "2026-04-01";
export const END = "2026-12-08"; // last complete day of data
export const NOW = "2026-12-09";

// ----------------------------------------------------------------- date helpers (ISO strings, UTC)
export const plus = (s: string, n: number) => new Date(Date.parse(s + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const eachDay = (from: string, to: string) => Array.from({ length: Math.max(0, dayDiff(from, to) + 1) }, (_, i) => plus(from, i));
export const monthKey = (s: string) => s.slice(0, 7);
export const monthIdx = (s: string) => Number(s.slice(5, 7)) - 4; // Apr = 0
export const daysInMonth = (s: string) => new Date(Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)), 0)).getUTCDate();
export const MONTHS = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthLabel = (k: string) => `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(k.slice(5, 7)) - 1]} ${k.slice(2, 4)}`;
export const inRange = (d: string, from: string, to: string) => d >= from && d <= to;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];

// ----------------------------------------------------------------- production
export const monthFactor = [0.96, 1.0, 1.02, 0.98, 1.0, 1.03, 0.99, 1.01, 1.0]; // Apr..Dec
export const planForMonth = (m: number) => {
  const t = Object.fromEntries(products.map((p) => [p.id, Math.round(p.target * monthFactor[m])]));
  const c = cascade(t, defaultNorms);
  return { targets: t, tmt: c.tmt, billet: c.billetTotal, dri: c.driTotal, sms: c.sms };
};

export interface ProdDay { date: string; tmt: number; billet: number; dri: number; planTmt: number; planBillet: number; planDri: number; downMin: number }
export interface Downtime { id: string; date: string; unit: "Rolling mill" | "SMS" | "DRI kiln" | "Power"; minutes: number; reason: string; lostMt: number }

const downReasons: Record<Downtime["unit"], string[]> = {
  "Rolling mill": ["Roll change", "Planned maintenance", "Guide misalignment", "Billet shortage from SMS"],
  SMS: ["Furnace relining", "Ladle refractory repair", "Power trip", "Scrap charging delay"],
  "DRI kiln": ["Kiln shell inspection", "Coal feed interruption", "Cooler repair", "Iron ore fines shortage"],
  Power: ["Grid interruption", "Transformer tripping", "Capacitor bank fault"],
};

function buildProduction() {
  const r = rng(11);
  const days: ProdDay[] = [];
  const down: Downtime[] = [];
  for (const date of eachDay(START, END)) {
    const m = monthIdx(date), dim = daysInMonth(date), pl = planForMonth(m);
    const planTmt = pl.tmt / dim, planBillet = pl.billet / dim, planDri = pl.dri / dim;
    const dec = dailyActuals.find((d) => d.date === date);
    if (dec) { days.push({ date, ...{ tmt: dec.tmt, billet: dec.billet, dri: dec.dri }, planTmt, planBillet, planDri, downMin: dec.tmt < 870 ? 95 : 20 }); continue; }
    let f = 0.935 + r() * 0.09, mins = Math.round(r() * 40);
    if (r() < 0.04) {
      f = 0.55 + r() * 0.2; mins = 240 + Math.round(r() * 300);
      const unit = pick(r, Object.keys(downReasons) as Downtime["unit"][]);
      down.push({ id: `DT-${down.length + 1}`, date, unit, minutes: mins, reason: pick(r, downReasons[unit]), lostMt: Math.round(planTmt * (1 - f)) });
    }
    days.push({
      date, tmt: Math.round(planTmt * f * (0.98 + r() * 0.04)), billet: Math.round(planBillet * f * (0.98 + r() * 0.04)), dri: Math.round(planDri * f * (0.97 + r() * 0.05)),
      planTmt, planBillet, planDri, downMin: mins,
    });
  }
  down.push({ id: "DT-D1", date: "2026-12-06", unit: "SMS", minutes: 95, reason: "Scrap charging delay", lostMt: 62 });
  return { days, down: down.sort((a, b) => b.date.localeCompare(a.date)) };
}
const prod = buildProduction();
export const prodDaily = prod.days;
export const downtimeLog = prod.down;

// ----------------------------------------------------------------- customers & orders
export interface Customer {
  id: string; name: string; city: string; segment: string; product: string; grade: string; salesperson: string;
  cycleDays: number; creditDays: number; since: string; contact: string; phone: string; lastOrder: string; monthlyMt: number;
}
export interface Order {
  id: string; date: string; customerId: string; product: string; grade: string; qty: number; rate: number; value: number;
  status: "Delivered" | "Dispatching" | "Booked"; dispatched: number; salesperson: string;
}
const cities = ["Ahmedabad", "Rajkot", "Mumbai", "Pune", "Indore", "Jaipur", "Surat", "Vadodara", "Nagpur", "Kolkata", "Hyderabad", "Bhopal", "Jodhpur", "Nashik"];
const segments = ["Infrastructure contractor", "Dealer / trader", "Fabricator", "Real-estate developer", "Precast & RMC", "Government works"];
const contacts = ["Procurement desk", "Purchase manager", "Site engineer", "Accounts head", "Director"];
const rateBase: Record<string, number[]> = {
  TMT: [52800, 53200, 53600, 54100, 53900, 54400, 55000, 55400, 54800],
  Billets: [37400, 37700, 38100, 38600, 38300, 38800, 39300, 39600, 39100],
  "Sponge iron": [22200, 22400, 22500, 22900, 22800, 23000, 23300, 23500, 23200],
  "Binding wire": [60500, 60800, 61000, 61300, 61100, 61500, 61900, 62200, 61800],
};
const pid = (p: string) => (p === "TMT" ? "tmt" : p === "Billets" ? "billet" : p === "Sponge iron" ? "dri" : "wire");

function buildSales() {
  const r = rng(29);
  const weight = (i: number) => 1 + ((i * 37) % 11) / 4;
  const sumW: Record<string, number> = {};
  crrSeed.forEach((c, i) => { sumW[c.product] = (sumW[c.product] ?? 0) + weight(i); });
  const customers: Customer[] = crrSeed.map((c, i) => {
    const target = products.find((p) => p.id === pid(c.product))!.target;
    return {
      id: c.id, name: c.name, city: cities[(i * 5) % cities.length], segment: segments[(i * 7) % segments.length], product: c.product, grade: c.grade,
      salesperson: c.salesperson, cycleDays: c.cycleDays, creditDays: [15, 30, 30, 45, 60][i % 5], since: `${2017 + (i % 8)}-0${1 + (i % 9)}-15`,
      contact: contacts[i % contacts.length], phone: `+91 98${String(10000000 + ((i * 7919) % 89999999)).slice(0, 8)}`, lastOrder: c.lastOrder,
      monthlyMt: Math.round((target * 0.97 * weight(i)) / sumW[c.product]),
    };
  });
  const orders: Omit<Order, "id">[] = [];
  customers.forEach((c) => {
    let d = c.lastOrder;
    while (d >= START) {
      const m = Math.max(0, monthIdx(d));
      const small = c.product === "Binding wire";
      const qty = Math.max(small ? 5 : 20, Math.round(((c.monthlyMt * c.cycleDays) / 30) * monthFactor[m] * (0.82 + r() * 0.36) / 5) * 5);
      const rate = Math.round((rateBase[c.product][m] * (0.992 + r() * 0.016)) / 50) * 50;
      const age = dayDiff(d, NOW);
      orders.push({
        date: d, customerId: c.id, product: c.product, grade: c.grade, qty, rate, value: qty * rate,
        status: age > 9 ? "Delivered" : age > 3 ? "Dispatching" : "Booked", dispatched: age > 9 ? qty : age > 3 ? Math.round(qty * (0.35 + r() * 0.4)) : 0, salesperson: c.salesperson,
      });
      d = plus(d, -(c.cycleDays + Math.round(r() * 6 - 3)));
    }
  });
  // Calibrate each full month so booked volume lands near that month's target (93–103%); December is left as generated.
  const groups = new Map<string, number[]>();
  orders.forEach((o, i) => { if (o.date >= "2026-12-01") return; const k = `${o.date.slice(0, 7)}|${o.product}`; groups.set(k, [...(groups.get(k) ?? []), i]); });
  groups.forEach((idx, k) => {
    const [mk, prod] = k.split("|");
    const target = products.find((p) => p.id === pid(prod))!.target * monthFactor[Number(mk.slice(5, 7)) - 4] * (0.93 + r() * 0.1);
    const have = idx.reduce((a, i) => a + orders[i].qty, 0);
    const f = Math.max(0.4, Math.min(4, target / have));
    idx.forEach((i) => { const q = Math.max(prod === "Binding wire" ? 5 : 20, Math.round((orders[i].qty * f) / 5) * 5); orders[i].qty = q; orders[i].value = q * orders[i].rate; if (orders[i].status === "Delivered") orders[i].dispatched = q; });
  });
  orders.sort((a, b) => a.date.localeCompare(b.date));
  return { customers, orders: orders.map((o, i) => ({ ...o, id: `SO-${7001000 + i * 3}` })) as Order[] };
}
const sales = buildSales();
export const customers = sales.customers;
export const orders = sales.orders;
export const salespeople = ["R. Sharma", "A. Sen", "V. Kumar"];

// ----------------------------------------------------------------- leads
export type LeadStage = "New" | "Contacted" | "Requirement captured" | "Quoted" | "Negotiation" | "Won" | "Lost";
export const leadStages: LeadStage[] = ["New", "Contacted", "Requirement captured", "Quoted", "Negotiation", "Won", "Lost"];
export interface Lead {
  id: string; company: string; contact: string; phone: string; city: string; source: string; product: string; qty: number; value: number;
  stage: LeadStage; owner: string; created: string; lastActivity: string; nextAction?: string; lostReason?: string; activities: { at: string; text: string }[];
}
const leadCo = ["Aashirwad Constructions", "Bhavani Infra Developers", "Chandra Realty", "Dwarka Steel Mart", "Eknath Builders", "Fortune Structures", "Gokul Projects", "Hariom Engineering", "Ishan Infrastructure", "Jalaram Traders", "Krishna Precast", "Laxmi Developers", "Mahavir Steel Centre", "Navkar Constructions", "Om Sai Infra", "Parshwa Buildcon", "Quest Fabricators", "Radhe Rebar", "Shivam Projects", "Tirupati Housing", "Uday Structurals", "Vraj Builders", "Welspun Contractors (sample)", "Yash Infra", "Zenith Roadworks", "Arihant Realty", "Balaji Hardware", "Citadel Projects", "Devbhumi Constructions", "Everest Metals", "Ganesh Infra", "Harsh Developers"];
const leadSrc = ["Website enquiry", "Dealer referral", "Tender portal", "Walk-in", "Existing customer", "Trade fair", "Cold outreach"];
const lostWhy = ["Price", "Chose another supplier", "Project postponed", "Credit terms", "Delivery timeline"];
const actTpl = ["Enquiry received", "First call made; requirement shared", "Site requirement captured", "Quotation sent", "Customer asked for revised rate", "Negotiation call held", "Order confirmed", "Marked lost"];

function buildLeads() {
  const r = rng(53);
  const out: Lead[] = [];
  for (let i = 0; i < 72; i++) {
    const age = Math.floor(Math.pow(r(), 1.6) * 250); // skew toward recent
    const created = plus(NOW, -(age + 1));
    const roll = r();
    let stage: LeadStage = roll < 0.12 ? "New" : roll < 0.26 ? "Contacted" : roll < 0.38 ? "Requirement captured" : roll < 0.52 ? "Quoted" : roll < 0.6 ? "Negotiation" : roll < 0.85 ? "Won" : "Lost";
    if (age > 120 && ["New", "Contacted"].includes(stage)) stage = r() < 0.5 ? "Lost" : "Won";
    const product = pick(r, ["TMT", "TMT", "TMT", "TMT", "Billets", "Binding wire", "Sponge iron"]);
    const qty = product === "Binding wire" ? 8 + Math.round(r() * 12) : 40 + Math.round(r() * 14) * 25;
    const rate = rateBase[product][Math.max(0, monthIdx(created))];
    const step = leadStages.indexOf(stage);
    const acts: Lead["activities"] = [];
    const idxs = stage === "Lost" ? [0, 1, 7] : stage === "Won" ? [0, 1, 2, 3, 6] : Array.from({ length: Math.min(4, step + 1) }, (_, k) => k + (k > 0 && step >= 3 && k === 2 ? 1 : 0));
    idxs.forEach((t, k) => acts.push({ at: plus(created, Math.min(age, k * 3 + (k ? 1 : 0))), text: actTpl[Math.min(t, 7)] }));
    const owner = salespeople[i % 3];
    const last = acts[acts.length - 1].at;
    out.push({
      id: `L-${2600 + i}`, company: leadCo[i % leadCo.length] + (i >= leadCo.length ? ` ${["II", "III"][Math.floor(i / leadCo.length) - 1] ?? ""}`.trimEnd() : ""),
      contact: pick(r, ["Mr. Shah", "Ms. Iyer", "Mr. Patel", "Mr. Khan", "Ms. Desai", "Mr. Verma", "Mr. Joshi"]), phone: `+91 97${String(10000000 + ((i * 6151) % 89999999)).slice(0, 8)}`,
      city: cities[(i * 3) % cities.length], source: pick(r, leadSrc), product, qty, value: qty * rate, stage, owner, created, lastActivity: last,
      nextAction: stage === "Won" || stage === "Lost" ? undefined : plus(NOW, Math.round(r() * 9) - 2), lostReason: stage === "Lost" ? pick(r, lostWhy) : undefined, activities: acts.reverse(),
    });
  }
  return out.sort((a, b) => b.created.localeCompare(a.created));
}
export const leadsSeed = buildLeads();

// ----------------------------------------------------------------- weighbridge tickets
export interface Ticket extends WeighRecord { date: string; netMt: number; variancePct: number; state: "Matched" | "Variance alert" | "Cleared" }
const matWeb: { m: string; party: string[]; kind: "Inbound" | "Outbound"; truck: number }[] = [
  { m: "Iron ore", party: ["Rann Mining Corporation", "Kutch Minerals Pvt Ltd", "Banni Iron Ore Traders"], kind: "Inbound", truck: 34 },
  { m: "Coal", party: ["Saurashtra Coal Traders", "Mahanadi Coal Logistics"], kind: "Inbound", truck: 32 },
  { m: "Dolomite", party: ["Western Dolomite Industries", "Lakhpat Minerals"], kind: "Inbound", truck: 30 },
  { m: "Ferrous scrap", party: ["Bharuch Scrap & Metals Co", "Alang Ferrous Traders"], kind: "Inbound", truck: 29 },
  { m: "Ferro alloys", party: ["Gujarat Ferro Alloys Pvt Ltd", "Vapi Alloy Supplies"], kind: "Inbound", truck: 10 },
  { m: "TMT", party: [], kind: "Outbound", truck: 26 },
  { m: "MS Billets", party: [], kind: "Outbound", truck: 28 },
  { m: "Sponge iron lump", party: [], kind: "Outbound", truck: 31 },
];
function buildTickets() {
  const r = rng(71);
  const out: Ticket[] = [];
  let n = 20000;
  const trucks = ["GJ-12-BX-4471", "GJ-12-AZ-0933", "MH-04-KP-2210", "GJ-12-BY-6782", "RJ-14-GC-1145", "GJ-12-BX-8820", "GJ-39-TT-3302", "GJ-12-AW-5518", "GJ-06-CD-7741", "GJ-12-BZ-1209", "GJ-12-AU-9038", "RJ-19-GB-3315"];
  for (const date of eachDay("2026-10-01", END)) {
    const count = 10 + Math.floor(r() * 7);
    for (let k = 0; k < count; k++) {
      const spec = matWeb[Math.floor(Math.pow(r(), 0.8) * matWeb.length)];
      const exp = +(spec.truck * (0.92 + r() * 0.14)).toFixed(1);
      const outlier = r() < 0.055;
      const v = outlier ? (r() < 0.5 ? -1 : 1) * (0.7 + r() * 1.9) : (r() - 0.5) * 0.55;
      const net = +(exp * (1 + v / 100)).toFixed(2);
      const tare = +(14.6 + r() * 1.8).toFixed(2);
      const cust = spec.kind === "Outbound" ? pick(r, customers.filter((c) => (spec.m === "TMT" ? c.product === "TMT" : spec.m === "MS Billets" ? c.product === "Billets" : c.product === "Sponge iron"))) : undefined;
      const variancePct = +(((net - exp) / exp) * 100).toFixed(2);
      const recent = dayDiff(date, END) <= 1;
      const state: Ticket["state"] = Math.abs(variancePct) <= 0.5 ? "Matched" : recent && r() < 0.7 ? "Variance alert" : "Cleared";
      out.push({
        id: `WB-${n++}`, date, vehicle: pick(r, trucks), direction: spec.kind, material: spec.m === "TMT" ? `TMT ${pick(r, ["Fe 500D", "Fe 550D"])} ${pick(r, [10, 12, 16, 20, 25])} mm` : spec.m,
        party: cust?.name ?? pick(r, spec.party), barcodeDoc: `${spec.kind === "Inbound" ? "GRN" : "DSP"}-${55000 + n}`, sapRef: `${spec.kind === "Inbound" ? "PO" : "SO"}-${spec.kind === "Inbound" ? 4500000 + (n % 140) : 7001000 + (n % 190) * 3}`,
        expectedMt: exp, grossMt: +(net + tare).toFixed(2), tareMt: tare, step: state === "Cleared" ? 7 : 5, channel: r() < 0.06 ? "WhatsApp slip" : "Weighbridge system",
        gateTime: `${String(5 + Math.floor((k / count) * 17)).padStart(2, "0")}:${String(Math.floor(r() * 60)).padStart(2, "0")}`, cleared: state === "Cleared", clearedBy: state === "Cleared" ? pick(r, ["Logistics head", "Stores head", "PPC planner"]) : undefined,
        clearNote: state === "Cleared" ? pick(r, ["Moisture / dunnage allowance", "Re-weighed, within tolerance", "Supplier credit note raised", "Scale recalibrated"]) : undefined, netMt: net, variancePct, state,
      });
    }
  }
  return out.sort((a, b) => (b.date + b.gateTime).localeCompare(a.date + a.gateTime));
}
export const tickets = buildTickets();

// ----------------------------------------------------------------- purchase orders & stock history
export interface PoRow { id: string; materialId: string; supplier: string; qty: number; rate: number; value: number; orderedOn: string; expected: string; received?: string; status: "Received" | "Received late" | "Open"; }
const poRate: Record<string, number> = { ore: 4900, coal: 6600, dolomite: 1800, scrap: 33000, alloys: 82000, refractory: 58000, consumables: 9500 };
function buildPos() {
  const r = rng(97);
  const out: PoRow[] = [];
  let n = 4500001;
  for (const m of materials) {
    const every = Math.max(5, Math.round(m.leadDays * 1.6));
    for (let d = 0; d < 252; d += every + Math.round(r() * 3)) {
      const orderedOn = plus(START, d);
      if (orderedOn > "2026-11-25") break;
      const supplier = pick(r, vendorShortlist[m.id]);
      const lot = Math.max(1, Math.round(m.dailyReq * (every + 2) * (0.85 + r() * 0.3)));
      const expected = plus(orderedOn, m.leadDays);
      const late = r() < (m.id === "ore" || m.id === "refractory" ? 0.28 : 0.14);
      const received = plus(expected, late ? 1 + Math.floor(r() * 5) : -Math.floor(r() * 2));
      const rate = Math.round(poRate[m.id] * (0.96 + r() * 0.08) / 10) * 10;
      out.push({ id: `PO-${n++}`, materialId: m.id, supplier, qty: lot, rate, value: lot * rate, orderedOn, expected, received, status: late ? "Received late" : "Received" });
    }
  }
  return out.sort((a, b) => b.orderedOn.localeCompare(a.orderedOn));
}
export const poHistory = buildPos();

export interface StockDay { date: string; stock: number; receipts: number; consumption: number }
function buildStock() {
  const r = rng(131);
  const out: Record<string, StockDay[]> = {};
  const days = eachDay(START, END);
  const N = days.length;
  const prodRatio = (date: string) => { const p = prodDaily.find((x) => x.date === date)!; return p.tmt / p.planTmt; };
  for (const m of materials) {
    const C = days.map((d) => m.dailyReq * prodRatio(d) * (0.96 + r() * 0.08));
    const L = m.stock;
    const P = Math.max(14, m.leadDays * 1.7), A = Math.min(L * 0.18, C[0] * 3);
    const drift = (i: number) => L * 0.12 * ((N - 1 - i) / N); // earlier stock a bit higher
    const T = days.map((_, i) => L + drift(i) + A * Math.sin((2 * Math.PI * (N - 1 - i)) / P));
    const lump = m.id === "ore" ? 4 : m.id === "coal" ? 2 : m.id === "refractory" ? 9 : 1;
    const R: number[] = days.map((_, i) => Math.max(0, (i === 0 ? 0 : T[i] - T[i - 1]) + C[i]));
    const R2 = R.map(() => 0);
    for (let i = 0; i < N; i += lump) { const end = Math.min(N - 1, i + lump - 1); R2[end] = R.slice(i, end + 1).reduce((a, b) => a + b, 0); }
    const S: number[] = [];
    // work backwards from today's closing stock so the series lands exactly on the current figure
    let close = L;
    for (let i = N - 1; i >= 0; i--) { S[i] = close; close = close - R2[i] + C[i]; }
    out[m.id] = days.map((date, i) => ({ date, stock: Math.round(S[i]), receipts: Math.round(R2[i]), consumption: Math.round(C[i]) }));
  }
  return out;
}
export const stockHistory = buildStock();
