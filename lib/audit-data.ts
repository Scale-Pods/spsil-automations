// Sample audit records. Every document value below is dummy data; mismatches are injected on purpose
// so that each verification rule can be seen working. Maps to future tables: audit_runs, audit_fields.
import { runAudit, type DocKey, type Side } from "./audit-engine";

export type FieldData = Record<string, Partial<Record<DocKey, string>>>;

export interface AuditRecord {
  id: string;
  side: Side;
  ref: string;
  party: string;
  material: string;
  date: string; // ISO
  data: FieldData;
  reviewer: string;
  decision?: "Approved" | "Rejected";
  decidedBy?: string;
  decidedOn?: string;
  note?: string;
}

const p2 = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const suppliers = [
  { name: "Kutch Minerals Private Limited", gstin: "24AABCK4412F1Z7", product: "Iron Ore Fines (Fe 62%)", hsn: "26011110", rate: 5150, unit: "MT" },
  { name: "Saurashtra Coal Traders Pvt Ltd", gstin: "24AAECS9031B1ZP", product: "Non-coking Coal (G-11)", hsn: "27011200", rate: 6300, unit: "MT" },
  { name: "Western Dolomite Industries Ltd", gstin: "24AAACW2270D1ZK", product: "Dolomite Lumps", hsn: "25181000", rate: 1900, unit: "MT" },
  { name: "Gujarat Ferro Alloys Pvt Ltd", gstin: "24AABCG6188H1Z2", product: "Ferro Manganese (HC)", hsn: "72021100", rate: 78500, unit: "MT" },
  { name: "Bharuch Scrap & Metals Co", gstin: "24AAFFB7745M1ZE", product: "Melting Scrap (HMS 1&2)", hsn: "72044900", rate: 32500, unit: "MT" },
  { name: "Mundra Refractories Pvt Ltd", gstin: "24AAGCM3350R1ZV", product: "Magnesia Carbon Bricks", hsn: "69025000", rate: 61000, unit: "MT" },
];
const vehicles = ["GJ12BX4471", "GJ12AU9038", "GJ39T2210", "RJ14GC6025", "GJ12BV7752", "MH04KL3391"];

// mutation per record index. "" = clean
const pMut = [
  "", "dateFmt", "", "name", "weightTol", "", "gstin", "", "amount", "", "vehicle", "",
  "", "hsn", "", "product", "", "weightBig", "", "batch", "", "dateFmt", "missingLR", "",
  "", "name", "", "vehicleTypo", "", "",
];

function purchase(i: number): AuditRecord {
  const s = suppliers[i % suppliers.length];
  const d = new Date(2026, 6, 6 + Math.round(i * 5.3) + (i % 3));
  const qty = 24 + ((i * 7) % 17) + (i % 4) * 0.35; // MT
  const amount = Math.round(qty * s.rate * 1.18);
  const invNo = `SI/26-27/${String(1180 + i * 9)}`;
  const longDate = `${p2(d.getDate())}-${MON[d.getMonth()]}-${d.getFullYear()}`;
  const veh = vehicles[(i * 5) % vehicles.length];
  const batch = `LOT-${d.getFullYear() % 100}${p2(d.getMonth() + 1)}-${300 + i}`;
  const w = `${qty.toFixed(2)} MT`;
  const data: FieldData = {
    invoiceNo: { invoice: invNo, eway: invNo, lr: invNo, grn: invNo },
    date: { invoice: longDate, eway: longDate, lr: longDate, grn: longDate },
    supplier: { invoice: s.name, eway: s.name, grn: s.name },
    gstin: { invoice: s.gstin, eway: s.gstin, grn: s.gstin },
    amount: { invoice: String(amount), eway: String(amount), grn: String(amount) },
    weight: { invoice: w, eway: w, lr: w },
    vehicle: { eway: veh, lr: veh },
    hsn: { invoice: s.hsn, eway: s.hsn },
    product: { invoice: s.product, eway: s.product, grn: s.product },
    batch: { invoice: batch, grn: batch },
    billTo: { invoice: "SPSIL Corporate Office, Gandhidham, Kutch, Gujarat" },
    shipTo: { invoice: "Shreeyam Integrated Steel Plant, Gandhidham, Kutch" },
    ewayNo: { eway: `5410${String(26000000 + i * 1371)}` },
    lrNo: { lr: `LR-${7700 + i * 13}` },
  };
  switch (pMut[i]) {
    case "dateFmt": {
      const short = `${p2(d.getDate())}-${MON[d.getMonth()]}-${String(d.getFullYear()).slice(2)}`;
      const slash = `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
      data.date = { invoice: longDate, eway: slash, lr: short, grn: longDate };
      break;
    }
    case "name": data.supplier.eway = s.name.replace("Private Limited", "Pvt Ltd").replace("Pvt Ltd", "Private Limited").replace("Ltd", "Limited"); data.supplier.grn = s.name.replace(/Pvt|Private/, "Pvt.").replace(/Ltd|Limited/, "Ltd."); break;
    case "weightTol": data.weight.lr = `${(qty + 0.06).toFixed(2)} MT`; break;
    case "weightBig": data.weight.lr = `${(qty + 0.9).toFixed(2)} MT`; break;
    case "gstin": data.gstin.eway = s.gstin.replace(/.{4}$/, "9Z1X").slice(0, 15); break;
    case "amount": data.amount.grn = String(amount + 1); break;
    case "vehicle": data.vehicle.lr = vehicles[(i * 5 + 2) % vehicles.length]; break;
    case "vehicleTypo": data.vehicle.lr = veh.replace(/\d$/, (c) => String((Number(c) + 1) % 10)); break;
    case "hsn": data.hsn.eway = s.hsn.slice(0, 6) + "90"; break;
    case "product": data.product.grn = s.product.replace("Ferro Manganese (HC)", "HC FeMn").replace("Iron Ore Fines", "Iron Ore").replace("Non-coking Coal", "Coal").replace("Dolomite Lumps", "Dolomite").replace("Melting Scrap", "Scrap").replace("Magnesia Carbon Bricks", "MgC Bricks"); break;
    case "batch": data.batch.grn = batch.replace(/\d$/, (c) => String((Number(c) + 3) % 10)); break;
    case "missingLR": data.lrNo = { lr: "" }; data.vehicle.lr = ""; break;
  }
  return {
    id: `P${String(i + 1).padStart(3, "0")}`, side: "Purchase", ref: invNo, party: s.name, material: s.product, date: iso(d), data,
    reviewer: ["Purchase team", "Finance controller", "Stores head"][i % 3],
  };
}

// ---------------------------------------------------------------- sales
const customers = [
  { name: "Apex Infratech Limited", broker: "Rajesh Mehta", rate: 54800, size: 16, length: 12, terms: "30 Days" },
  { name: "Kolkata Builders Corporation", broker: "Anil Sen", rate: 55200, size: 12, length: 12, terms: "15 Days" },
  { name: "Gujarat Shelters Private Limited", broker: "Direct", rate: 54500, size: 10, length: 12, terms: "45 Days" },
  { name: "Sundaram Constructions", broker: "Vikram Kumar", rate: 56100, size: 20, length: 12, terms: "30 Days" },
  { name: "Deccan Infra Projects Limited", broker: "Rajesh Mehta", rate: 55800, size: 25, length: 12, terms: "60 Days" },
];
const sMut = ["", "qtyTol", "", "rate", "", "broker", "terms", "", "billTo", "", "qtyBig", "", "size", "", ""];

function sales(i: number): AuditRecord {
  const c = customers[i % customers.length];
  const d = new Date(2026, 8, 3 + Math.round(i * 6.8));
  const qty = 18 + ((i * 3) % 9) + 0.5;
  const ord = `SO-26-${2210 + i * 7}`;
  const po = `PO/${String.fromCharCode(65 + (i % 5))}${400 + i * 11}`;
  const data: FieldData = {
    orderNo: { invoice: ord, sheet: ord },
    partyOrderNo: { invoice: po, sheet: po },
    broker: { invoice: c.broker, sheet: c.broker },
    billTo: { invoice: c.name, sheet: c.name },
    rate: { invoice: String(c.rate), sheet: String(c.rate) },
    qty: { invoice: qty.toFixed(2), sheet: qty.toFixed(2) },
    terms: { invoice: c.terms, sheet: c.terms },
    size: { invoice: String(c.size), sheet: String(c.size) },
    length: { invoice: String(c.length), sheet: String(c.length) },
  };
  switch (sMut[i]) {
    case "qtyTol": data.qty.sheet = (qty + 0.2).toFixed(2); break;
    case "qtyBig": data.qty.sheet = (qty + 0.8).toFixed(2); break;
    case "rate": data.rate.sheet = String(c.rate - 650); break;
    case "broker": data.broker.sheet = c.broker.replace("Rajesh", "Rajes").replace("Anil", "Anill").replace("Vikram", "Vikrm"); break;
    case "terms": data.terms.sheet = c.terms === "30 Days" ? "45 Days" : "30 Days"; break;
    case "billTo": data.billTo.sheet = c.name.replace("Limited", "Ltd").replace("Corporation", "Corp").replace("Private", "Pvt"); break;
    case "size": data.size.sheet = String(c.size + 2); break;
  }
  return {
    id: `S${String(i + 1).padStart(3, "0")}`, side: "Sales", ref: ord, party: c.name, material: `TMT Fe 500D ${c.size} mm`, date: iso(d), data,
    reviewer: ["Sales ops", "Finance controller"][i % 2],
  };
}

const base: AuditRecord[] = [
  ...Array.from({ length: pMut.length }, (_, i) => purchase(i)),
  ...Array.from({ length: sMut.length }, (_, i) => sales(i)),
];

// A few decisions already recorded, the rest awaiting review
const seededDecisions: Record<string, Pick<AuditRecord, "decision" | "decidedBy" | "decidedOn" | "note">> = {
  P002: { decision: "Approved", decidedBy: "Purchase head", decidedOn: "2026-07-22", note: "Date formats only" },
  P004: { decision: "Approved", decidedBy: "Finance controller", decidedOn: "2026-08-02" },
  P005: { decision: "Approved", decidedBy: "Purchase head", decidedOn: "2026-08-09", note: "Within weighing tolerance" },
  P007: { decision: "Rejected", decidedBy: "Finance controller", decidedOn: "2026-08-18", note: "GSTIN mismatch returned to supplier" },
  P009: { decision: "Rejected", decidedBy: "Finance controller", decidedOn: "2026-08-30", note: "₹1 difference referred back" },
  P011: { decision: "Rejected", decidedBy: "Purchase head", decidedOn: "2026-09-08" },
  S002: { decision: "Approved", decidedBy: "Sales head", decidedOn: "2026-09-16" },
  S004: { decision: "Rejected", decidedBy: "Finance controller", decidedOn: "2026-09-30", note: "Rate differs from sheet" },
};

export const auditSeed: AuditRecord[] = base
  .map((r) => ({ ...r, ...(seededDecisions[r.id] ?? {}) }))
  .sort((a, b) => b.date.localeCompare(a.date));

export const statusOf = (r: AuditRecord) => runAudit(r.side, r.data);

// Sample sets offered as "upload" shortcuts in the workbenches
export const sampleSets = (side: Side) => auditSeed.filter((r) => r.side === side);
