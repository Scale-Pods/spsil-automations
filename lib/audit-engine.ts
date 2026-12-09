// Document cross-verification engine for the Audit Checker module.
// Pure functions: the same rules can later run server-side against real extractions.

export type Verdict = "match" | "partial" | "mismatch" | "critical" | "missing";
export type Side = "Purchase" | "Sales";

export type PurchaseDoc = "invoice" | "eway" | "lr" | "grn";
export type SalesDoc = "invoice" | "sheet";
export type DocKey = PurchaseDoc | SalesDoc;

export const docLabel: Record<string, string> = {
  invoice: "Invoice", eway: "E-Way Bill", lr: "LR copy", grn: "GRN", sheet: "Sheet",
};

type Kind =
  | "id" | "date" | "name" | "gstin" | "amount" | "weight" | "vehicle" | "hsn"
  | "product" | "address" | "number" | "terms" | "qty" | "presence";

export interface FieldDef {
  key: string;
  label: string;
  kind: Kind;
  docs: DocKey[];
  hint: string;
  critical?: boolean;
}

export const purchaseDocs: PurchaseDoc[] = ["invoice", "eway", "lr", "grn"];
export const salesDocs: SalesDoc[] = ["invoice", "sheet"];

export const purchaseFields: FieldDef[] = [
  { key: "invoiceNo", label: "Invoice number", kind: "id", docs: ["invoice", "eway", "lr", "grn"], hint: "Must appear identically on all four documents" },
  { key: "date", label: "Date", kind: "date", docs: ["invoice", "eway", "lr", "grn"], hint: "24-May-26, 24/05/2026 and 24-May-2026 are treated as the same date" },
  { key: "supplier", label: "Supplier name", kind: "name", docs: ["invoice", "eway", "grn"], hint: "Pvt / Private and Ltd / Limited variants are tolerated" },
  { key: "gstin", label: "Supplier GSTIN", kind: "gstin", docs: ["invoice", "eway", "grn"], hint: "Exact match required. A mismatch is a tax-compliance issue", critical: true },
  { key: "amount", label: "Amount (₹)", kind: "amount", docs: ["invoice", "eway", "grn"], hint: "Even a ₹1 difference is flagged" },
  { key: "weight", label: "Weight / quantity", kind: "weight", docs: ["invoice", "eway", "lr"], hint: "Weighing tolerance of 0.3% is allowed; anything above is flagged" },
  { key: "vehicle", label: "Vehicle number", kind: "vehicle", docs: ["eway", "lr"], hint: "A different truck suggests the wrong consignment" },
  { key: "hsn", label: "HSN code", kind: "hsn", docs: ["invoice", "eway"], hint: "First 4–6 digits compared; later-digit drift is a sub-classification issue" },
  { key: "product", label: "Product / description", kind: "product", docs: ["invoice", "eway", "grn"], hint: "Short-form and long-form names (MS / Mild Steel) are recognised" },
  { key: "batch", label: "Batch / lot number", kind: "id", docs: ["invoice", "grn"], hint: "Confirms the correct material lot was received" },
  { key: "billTo", label: "Bill-to address", kind: "address", docs: ["invoice"], hint: "Checked against SPSIL's configured billing locations" },
  { key: "shipTo", label: "Ship-to address", kind: "address", docs: ["invoice"], hint: "Checked against SPSIL's configured delivery locations" },
  { key: "ewayNo", label: "E-way bill number", kind: "presence", docs: ["eway"], hint: "Must be present on the e-way bill" },
  { key: "lrNo", label: "LR number", kind: "presence", docs: ["lr"], hint: "Must be present on the LR copy" },
];

export const salesFields: FieldDef[] = [
  { key: "orderNo", label: "Order number", kind: "id", docs: ["invoice", "sheet"], hint: "SPSIL internal order number" },
  { key: "partyOrderNo", label: "Party order number", kind: "id", docs: ["invoice", "sheet"], hint: "Customer's own reference" },
  { key: "broker", label: "Broker name", kind: "name", docs: ["invoice", "sheet"], hint: "Spelling variations such as Rajesh / Rajes are tolerated" },
  { key: "billTo", label: "Bill-to name", kind: "name", docs: ["invoice", "sheet"], hint: "Spelling variations and common abbreviations tolerated" },
  { key: "rate", label: "Rate (₹ / MT)", kind: "number", docs: ["invoice", "sheet"], hint: "Compared as a number" },
  { key: "qty", label: "Quantity (MT)", kind: "qty", docs: ["invoice", "sheet"], hint: "Up to 250 kg difference is accepted as rounding" },
  { key: "terms", label: "Payment terms", kind: "terms", docs: ["invoice", "sheet"], hint: "Numeric part (days) is extracted and compared" },
  { key: "size", label: "Size (mm)", kind: "number", docs: ["invoice", "sheet"], hint: "Compared as a number" },
  { key: "length", label: "Length (m)", kind: "number", docs: ["invoice", "sheet"], hint: "Compared as a number" },
];

// Locations are configurable. Sample values for the demo.
export const knownBillTo = ["gandhidham", "kutch"];
export const knownShipTo = ["gandhidham", "kutch", "plant"];

// ----------------------------------------------------------------- normalisers
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function parseDate(s: string): string | null {
  const t = s.trim().toLowerCase();
  if (!t) return null;
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = t.match(/^(\d{1,2})[-/. ]([a-z]{3})[a-z]*[-/. ,]+(\d{2,4})$/);
  if (m) {
    const mo = MONTHS.indexOf(m[2]);
    if (mo < 0) return null;
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return `${y}-${String(mo + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  return null;
}

const alnum = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
export const num = (s: string) => {
  const n = parseFloat(s.replace(/[₹,\s]/g, "").replace(/[a-z/]+$/i, ""));
  return Number.isFinite(n) ? n : NaN;
};
const toKg = (s: string) => {
  const n = num(s);
  if (!Number.isFinite(n)) return NaN;
  return /kg/i.test(s) ? n : n * 1000; // default unit MT
};
const normName = (s: string) =>
  s.toLowerCase().replace(/&/g, " and ").replace(/\bpvt\b\.?/g, "private").replace(/\bltd\b\.?/g, "limited")
    .replace(/\bco\b\.?/g, "company").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const tokens = (s: string) => new Set(s.split(" ").filter(Boolean));
function overlap(a: string, b: string) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let k = 0;
  A.forEach((t) => B.has(t) && k++);
  return k / Math.max(A.size, B.size);
}
function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const SYN: [RegExp, string][] = [[/\bms\b/g, "mild steel"], [/\bfemn\b/g, "ferro manganese"], [/\bsimn\b/g, "silico manganese"], [/\bhcfemn\b/g, "high carbon ferro manganese"], [/\bdri\b/g, "sponge iron"], [/\bhr\b/g, "hot rolled"]];
const normProduct = (s: string) => SYN.reduce((x, [r, v]) => x.replace(r, v), normName(s));

// ----------------------------------------------------------------- comparison
export interface FieldResult {
  def: FieldDef;
  verdict: Verdict;
  reason: string;
  values: Partial<Record<DocKey, string>>;
  cellVerdict: Partial<Record<DocKey, Verdict>>;
}

const rank: Record<Verdict, number> = { match: 0, partial: 1, missing: 2, mismatch: 3, critical: 4 };
const worst = (a: Verdict, b: Verdict) => (rank[a] >= rank[b] ? a : b);

function pair(kind: Kind, a: string, b: string, def: FieldDef): { v: Verdict; why: string } {
  switch (kind) {
    case "id": return alnum(a) === alnum(b) ? { v: "match", why: "" } : { v: "mismatch", why: `“${a}” vs “${b}”` };
    case "date": {
      const x = parseDate(a), y = parseDate(b);
      if (!x || !y) return { v: "partial", why: "Date could not be read" };
      return x === y ? { v: "match", why: "" } : { v: "mismatch", why: `${x} vs ${y}` };
    }
    case "name": {
      const x = normName(a), y = normName(b);
      if (x === y) return { v: "match", why: a === b ? "" : "Equivalent after normalising Pvt/Ltd" };
      if (overlap(x, y) >= 0.6 || lev(x, y) <= 2) return { v: "partial", why: "Close variation in spelling" };
      return { v: "mismatch", why: `“${a}” vs “${b}”` };
    }
    case "gstin": return a.trim().toUpperCase() === b.trim().toUpperCase() ? { v: "match", why: "" } : { v: "critical", why: `GSTIN ${a.trim()} vs ${b.trim()}. Tax compliance issue` };
    case "amount": {
      const x = num(a), y = num(b);
      if (isNaN(x) || isNaN(y)) return { v: "partial", why: "Amount could not be read" };
      const d = Math.abs(x - y);
      return d < 0.5 ? { v: "match", why: "" } : { v: "mismatch", why: `Differs by ₹${d.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` };
    }
    case "weight": {
      const x = toKg(a), y = toKg(b);
      if (isNaN(x) || isNaN(y)) return { v: "partial", why: "Weight could not be read" };
      const d = Math.abs(x - y), pct = (d / Math.max(x, y)) * 100;
      if (d < 1) return { v: "match", why: "" };
      return pct <= 0.3 ? { v: "partial", why: `${d.toFixed(0)} kg (${pct.toFixed(2)}%) within weighing tolerance` } : { v: "mismatch", why: `${(d / 1000).toFixed(2)} MT (${pct.toFixed(2)}%) beyond tolerance` };
    }
    case "vehicle": {
      const x = alnum(a), y = alnum(b);
      if (x === y) return { v: "match", why: "" };
      return lev(x, y) <= 1 ? { v: "partial", why: "One character differs. Possible OCR slip" } : { v: "mismatch", why: `${a} vs ${b}. Different vehicle` };
    }
    case "hsn": {
      const x = a.replace(/\D/g, ""), y = b.replace(/\D/g, "");
      if (x === y) return { v: "match", why: "" };
      return x.slice(0, 4) === y.slice(0, 4) ? { v: "partial", why: "Same heading, later digits differ (sub-classification)" } : { v: "mismatch", why: `${x} vs ${y}. Different heading` };
    }
    case "product": {
      const x = normProduct(a), y = normProduct(b);
      if (x === y) return { v: "match", why: a === b ? "" : "Same product, different wording" };
      return overlap(x, y) >= 0.5 || x.includes(y) || y.includes(x) ? { v: "partial", why: "Partial wording match" } : { v: "mismatch", why: `“${a}” vs “${b}”` };
    }
    case "number": {
      const x = num(a), y = num(b);
      if (isNaN(x) || isNaN(y)) return { v: "partial", why: "Number could not be read" };
      return x === y ? { v: "match", why: "" } : { v: "mismatch", why: `${x} vs ${y}` };
    }
    case "qty": {
      const x = num(a), y = num(b);
      if (isNaN(x) || isNaN(y)) return { v: "partial", why: "Quantity could not be read" };
      const d = Math.abs(x - y) * 1000;
      if (d < 1) return { v: "match", why: "" };
      return d <= 250 ? { v: "partial", why: `${d.toFixed(0)} kg within 250 kg rounding allowance` } : { v: "mismatch", why: `${(d / 1000).toFixed(2)} MT difference` };
    }
    case "terms": {
      const x = a.match(/\d+/)?.[0], y = b.match(/\d+/)?.[0];
      return x && y && x === y ? { v: "match", why: "" } : { v: "mismatch", why: `${a} vs ${b}` };
    }
    default: return { v: "match", why: def.label };
  }
}

export function compareField(def: FieldDef, values: Partial<Record<DocKey, string>>): FieldResult {
  const cellVerdict: Partial<Record<DocKey, Verdict>> = {};
  const given = def.docs.filter((d) => (values[d] ?? "").trim() !== "");
  const absent = def.docs.filter((d) => (values[d] ?? "").trim() === "");

  if (def.kind === "presence") {
    const ok = given.length > 0;
    def.docs.forEach((d) => (cellVerdict[d] = ok ? "match" : "missing"));
    return { def, verdict: ok ? "match" : "missing", reason: ok ? "" : "Not found on the document", values, cellVerdict };
  }
  if (def.kind === "address") {
    const v = (values.invoice ?? "").trim();
    if (!v) return { def, verdict: "missing", reason: "Address missing", values, cellVerdict: { invoice: "missing" } };
    const known = def.key === "billTo" ? knownBillTo : knownShipTo;
    const ok = known.some((k) => v.toLowerCase().includes(k));
    return { def, verdict: ok ? "match" : "mismatch", reason: ok ? "" : "Not a configured SPSIL location", values, cellVerdict: { invoice: ok ? "match" : "mismatch" } };
  }

  let verdict: Verdict = "match";
  const reasons: string[] = [];
  absent.forEach((d) => { cellVerdict[d] = "missing"; });
  if (absent.length) { verdict = "missing"; reasons.push(`Missing on ${absent.map((d) => docLabel[d]).join(", ")}`); }
  if (given.length < 2) {
    given.forEach((d) => (cellVerdict[d] = verdict === "missing" ? "partial" : "match"));
    return { def, verdict, reason: reasons.join("; "), values, cellVerdict };
  }
  // Compare every document against the first one given (the reference), flag cells that disagree.
  const ref = given[0];
  given.forEach((d) => (cellVerdict[d] = "match"));
  for (const d of given.slice(1)) {
    const r = pair(def.kind, values[ref]!, values[d]!, def);
    if (r.v !== "match") {
      cellVerdict[d] = worst(cellVerdict[d] ?? "match", r.v);
      if (rank[r.v] > rank[cellVerdict[ref] ?? "match"]) cellVerdict[ref] = r.v === "critical" ? "critical" : r.v;
    }
    if (r.why) reasons.push(`${docLabel[ref]} vs ${docLabel[d]}: ${r.why}`);
    verdict = worst(verdict, r.v);
  }
  return { def, verdict, reason: reasons.join("; "), values, cellVerdict };
}

export type AuditStatus = "MATCH" | "REVIEW" | "CRITICAL";

export interface AuditRun {
  results: FieldResult[];
  score: number; // 0–100
  status: AuditStatus;
  counts: Record<Verdict, number>;
  issues: FieldResult[];
}

export function runAudit(side: Side, data: Record<string, Partial<Record<DocKey, string>>>): AuditRun {
  const fields = side === "Purchase" ? purchaseFields : salesFields;
  const results = fields.map((f) => compareField(f, data[f.key] ?? {}));
  const counts: Record<Verdict, number> = { match: 0, partial: 0, mismatch: 0, critical: 0, missing: 0 };
  results.forEach((r) => counts[r.verdict]++);
  const score = Math.round(((counts.match + counts.partial * 0.5) / results.length) * 100);
  const issues = results.filter((r) => r.verdict !== "match");
  const status: AuditStatus = counts.critical > 0 || counts.mismatch + counts.missing >= 3 ? "CRITICAL" : issues.length ? "REVIEW" : "MATCH";
  return { results, score, status, counts, issues };
}

export const verdictLabel: Record<Verdict, string> = { match: "Match", partial: "Partial match", mismatch: "Mismatch", critical: "Critical", missing: "Missing" };
