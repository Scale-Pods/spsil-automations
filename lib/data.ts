// -----------------------------------------------------------------------------
// Dummy data. Every figure here is a SAMPLE — none of it is SPSIL data.
// Shape mirrors the tables we will create in Supabase (see lib/repo.ts).
// -----------------------------------------------------------------------------
import type {
  AuditDoc, Capacities, ChecklistItem, Connector, CrrCustomer, DailyActual, Employee, Kpi,
  MappingRule, Material, Norms, Phase, ProcurementAction, Product, PurchaseOrder, SapTxn, WeighRecord,
} from "./types";

export const products: Product[] = [
  { id: "tmt", name: "TMT Bars", unit: "MT", target: 30000, basis: "Fe 500D / Fe 550D, 8–32 mm" },
  { id: "billet", name: "Steel Billets (external sale)", unit: "MT", target: 6000, basis: "MS billets 100×100, 130×130" },
  { id: "dri", name: "Sponge Iron / DRI (external sale)", unit: "MT", target: 4500, basis: "Lump & fines" },
  { id: "wire", name: "Binding Wire", unit: "MT", target: 500, basis: "18–22 gauge" },
];

// Placeholder conversion norms — PLACEHOLDERS ONLY. The proposal states no ratios are assumed;
// SPSIL supplies validated norms during discovery.
export const defaultNorms: Norms = { rollingYield: 0.955, smsYield: 0.96, driPerSteel: 0.62 };
export const capacities: Capacities = { rollingMill: 34000, sms: 38500, dri: 30000 };

const d = (n: number) => `2026-12-${String(n).padStart(2, "0")}`;
export const dailyActuals: DailyActual[] = [
  { date: d(1), tmt: 902, billet: 1180, dri: 880 },
  { date: d(2), tmt: 931, billet: 1215, dri: 915 },
  { date: d(3), tmt: 874, billet: 1150, dri: 860 },
  { date: d(4), tmt: 948, billet: 1240, dri: 940 },
  { date: d(5), tmt: 905, billet: 1190, dri: 905 },
  { date: d(6), tmt: 861, billet: 1120, dri: 845 },
  { date: d(7), tmt: 917, billet: 1205, dri: 890 },
  { date: d(8), tmt: 942, billet: 1230, dri: 925 },
];

export const departments = ["Production", "Rolling Mill", "DRI Plant", "Procurement", "Stores", "Logistics", "Sales"] as const;

export const deptPerformance = [
  { dept: "Production", target: 100, actual: 94 },
  { dept: "Rolling Mill", target: 100, actual: 97 },
  { dept: "DRI Plant", target: 100, actual: 96 },
  { dept: "Procurement", target: 100, actual: 91 },
  { dept: "Stores", target: 100, actual: 95 },
  { dept: "Logistics", target: 100, actual: 89 },
  { dept: "Sales", target: 100, actual: 93 },
];

export const materials: Material[] = [
  { id: "ore", name: "Iron ore", unit: "MT", stock: 21500, reserved: 2000, dailyReq: 1380, safety: 8000, leadDays: 16, source: "Rail rake" },
  { id: "coal", name: "Coal", unit: "MT", stock: 9800, reserved: 1200, dailyReq: 780, safety: 4500, leadDays: 8, source: "Road + rail" },
  { id: "dolomite", name: "Dolomite", unit: "MT", stock: 650, reserved: 150, dailyReq: 110, safety: 800, leadDays: 6, source: "Road" },
  { id: "scrap", name: "Ferrous scrap", unit: "MT", stock: 3100, reserved: 300, dailyReq: 210, safety: 1200, leadDays: 7, source: "Road" },
  { id: "alloys", name: "Ferro alloys", unit: "MT", stock: 95, reserved: 10, dailyReq: 8, safety: 40, leadDays: 5, source: "Road" },
  { id: "refractory", name: "Refractories & linings", unit: "MT", stock: 120, reserved: 0, dailyReq: 3, safety: 30, leadDays: 14, source: "Road" },
  { id: "consumables", name: "Other consumables", unit: "lot", stock: 340, reserved: 20, dailyReq: 12, safety: 100, leadDays: 4, source: "Road" },
];

export const purchaseOrders: PurchaseOrder[] = [
  { id: "PO-4500117", materialId: "ore", supplier: "Kutch Minerals Pvt Ltd", qty: 12000, orderedOn: "2026-12-02", expected: "2026-12-26", status: "Delayed" },
  { id: "PO-4500121", materialId: "coal", supplier: "Saurashtra Coal Traders", qty: 6000, orderedOn: "2026-12-04", expected: "2026-12-15", status: "On time" },
  { id: "PO-4500124", materialId: "scrap", supplier: "Bharuch Scrap & Metals Co", qty: 1500, orderedOn: "2026-12-06", expected: "2026-12-14", status: "On time" },
  { id: "PO-4500126", materialId: "refractory", supplier: "Mundra Refractories Pvt Ltd", qty: 40, orderedOn: "2026-12-07", expected: "2026-12-30", status: "On time" },
  { id: "PO-4500129", materialId: "alloys", supplier: "Gujarat Ferro Alloys Pvt Ltd", qty: 50, orderedOn: "2026-12-08", expected: "2026-12-13", status: "Awaiting approval" },
];

export const vendorShortlist: Record<string, string[]> = {
  ore: ["Kutch Minerals Pvt Ltd", "Rann Mining Corporation", "Banni Iron Ore Traders"],
  coal: ["Saurashtra Coal Traders", "Mahanadi Coal Logistics"],
  dolomite: ["Western Dolomite Industries", "Lakhpat Minerals", "Abdasa Stone Works"],
  scrap: ["Bharuch Scrap & Metals Co", "Alang Ferrous Traders"],
  alloys: ["Gujarat Ferro Alloys Pvt Ltd", "Vapi Alloy Supplies"],
  refractory: ["Mundra Refractories Pvt Ltd"],
  consumables: ["Gandhidham Industrial Stores"],
};

export const procurementActionsSeed: ProcurementAction[] = [
  { id: "PA-0091", materialId: "dolomite", stage: "Recommendation prepared" },
  { id: "PA-0092", materialId: "ore", stage: "Recommendation prepared" },
  { id: "PA-0093", materialId: "coal", stage: "Alert generated" },
];

export const weighSeed: WeighRecord[] = [
  { id: "WB-20961", vehicle: "GJ-12-BX-4471", direction: "Outbound", material: "TMT Fe 550D 16 mm", party: "Apex Infratech Ltd", barcodeDoc: "DSP-88121", sapRef: "SO-7001882", expectedMt: 24.0, grossMt: 40.18, tareMt: 16.14, step: 5, channel: "Weighbridge system", gateTime: "06:12" },
  { id: "WB-20962", vehicle: "GJ-12-AZ-0933", direction: "Inbound", material: "Dolomite", party: "Western Dolomite Industries", barcodeDoc: "GRN-55812", sapRef: "PO-4500098", expectedMt: 30.0, grossMt: 44.9, tareMt: 15.1, step: 5, channel: "Weighbridge system", gateTime: "06:40" },
  { id: "WB-20963", vehicle: "MH-04-KP-2210", direction: "Outbound", material: "MS Billets 130×130", party: "Kolkata Builders Corp", barcodeDoc: "DSP-88124", sapRef: "SO-7001889", expectedMt: 28.5, grossMt: 43.97, tareMt: 15.46, step: 5, channel: "Weighbridge system", gateTime: "07:05" },
  { id: "WB-20964", vehicle: "GJ-12-BY-6782", direction: "Inbound", material: "Coal", party: "Saurashtra Coal Traders", barcodeDoc: "GRN-55814", sapRef: "PO-4500091", expectedMt: 32.0, grossMt: 47.4, tareMt: 15.6, step: 5, channel: "Weighbridge system", gateTime: "07:31" },
  { id: "WB-20965", vehicle: "RJ-14-GC-1145", direction: "Outbound", material: "TMT Fe 500D 12 mm", party: "Eastern Structurals", barcodeDoc: "DSP-88127", sapRef: "SO-7001893", expectedMt: 26.0, grossMt: 41.9, tareMt: 15.92, step: 5, channel: "WhatsApp slip", gateTime: "08:02" },
  { id: "WB-20966", vehicle: "GJ-12-BX-8820", direction: "Inbound", material: "Ferrous scrap", party: "Bharuch Scrap & Metals Co", barcodeDoc: "GRN-55816", sapRef: "PO-4500085", expectedMt: 29.0, grossMt: 44.1, tareMt: 15.1, step: 5, channel: "Weighbridge system", gateTime: "08:27" },
  { id: "WB-20967", vehicle: "GJ-39-TT-3302", direction: "Outbound", material: "Sponge iron lump", party: "Western Alloys", barcodeDoc: "DSP-88130", sapRef: "SO-7001897", expectedMt: 31.0, grossMt: 46.2, tareMt: 15.2, step: 4, channel: "Weighbridge system", gateTime: "09:10" },
  { id: "WB-20968", vehicle: "GJ-12-AW-5518", direction: "Inbound", material: "Iron ore", party: "Rann Mining Corporation", barcodeDoc: "GRN-55819", sapRef: "PO-4500102", expectedMt: 34.0, grossMt: 49.8, tareMt: 15.8, step: 3, channel: "Weighbridge system", gateTime: "09:42" },
  { id: "WB-20969", vehicle: "GJ-06-CD-7741", direction: "Outbound", material: "Binding wire", party: "Narmada Hardware", barcodeDoc: "DSP-88133", sapRef: "SO-7001901", expectedMt: 8.0, step: 2, channel: "Weighbridge system", gateTime: "10:05" },
  { id: "WB-20970", vehicle: "GJ-12-BZ-1209", direction: "Inbound", material: "Ferro alloys", party: "Vapi Alloy Supplies", barcodeDoc: "GRN-55821", sapRef: "PO-4500104", expectedMt: 10.0, step: 1, channel: "Weighbridge system", gateTime: "10:21" },
];

// ---------------------------------------------------------------- HR
export const employees: Employee[] = [
  {
    id: "SP-1042", name: "Meera Joshi", dept: "Procurement", role: "Senior Purchase Executive", manager: "Head – Procurement",
    kras: [
      { kra: "Procurement", kpi: "PO turnaround (days)", unit: "days", target: 2.5, actual: 2.72, lowerIsBetter: true, trend: [86, 88, 89, 90, 91, 92] },
      { kra: "Procurement", kpi: "Delivery within required timeline", unit: "%", target: 95, actual: 91.2, trend: [84, 86, 88, 89, 90, 96] },
      { kra: "Procurement", kpi: "Pending procurement actions", unit: "no.", target: 5, actual: 6, lowerIsBetter: true, trend: [78, 80, 83, 82, 84, 83] },
    ],
    pending: ["Approve vendor for dolomite requirement (PA-0091)", "Chase delayed PO-4500117 (iron ore)"],
  },
  {
    id: "SP-1107", name: "Rohit Desai", dept: "Production", role: "Shift Superintendent – SMS", manager: "GM – Production",
    kras: [
      { kra: "Production", kpi: "Planned vs actual output", unit: "%", target: 100, actual: 88, trend: [90, 91, 89, 87, 88, 88] },
      { kra: "Production", kpi: "Material consumption performance", unit: "%", target: 100, actual: 94, trend: [92, 93, 94, 93, 95, 94] },
      { kra: "Production", kpi: "Production variance (MT/day)", unit: "MT", target: 40, actual: 52, lowerIsBetter: true, trend: [74, 76, 79, 77, 78, 77] },
    ],
    pending: ["Explain SMS shortfall on 3 Dec", "Review heat-cycle log for EIF-3"],
  },
  {
    id: "SP-1213", name: "Anita Varma", dept: "Sales", role: "Regional Sales Manager", manager: "CMO",
    kras: [
      { kra: "Sales", kpi: "Order fulfilment", unit: "%", target: 98, actual: 94.1, trend: [92, 93, 94, 95, 95, 96] },
      { kra: "Sales", kpi: "Sales target achievement", unit: "%", target: 100, actual: 97, trend: [93, 94, 96, 95, 97, 97] },
      { kra: "Sales", kpi: "Customer order performance", unit: "%", target: 100, actual: 95, trend: [91, 92, 93, 94, 94, 95] },
    ],
    pending: ["Close 3 overdue customer follow-ups"],
  },
  {
    id: "SP-1168", name: "Imran Qureshi", dept: "Stores", role: "Stores Officer", manager: "Head – Stores",
    kras: [
      { kra: "Stores", kpi: "GRN posting within 4 hrs", unit: "%", target: 98, actual: 95.5, trend: [90, 92, 93, 95, 95, 97] },
      { kra: "Stores", kpi: "Stock accuracy", unit: "%", target: 99, actual: 98.2, trend: [95, 96, 97, 97, 98, 99] },
    ],
    pending: ["Reconcile dolomite physical stock"],
  },
  {
    id: "SP-1231", name: "Karan Mehta", dept: "Logistics", role: "Dispatch Coordinator", manager: "Head – Logistics",
    kras: [
      { kra: "Logistics", kpi: "On-time dispatch", unit: "%", target: 96, actual: 84.5, trend: [88, 87, 85, 86, 85, 88] },
      { kra: "Logistics", kpi: "Weighbridge variance closures", unit: "%", target: 100, actual: 90, trend: [82, 85, 88, 89, 90, 90] },
    ],
    pending: ["Clear 2 weighbridge variance alerts", "Update gate pass for WB-20969"],
  },
  {
    id: "SP-1089", name: "Neha Bhatt", dept: "Production", role: "Rolling Mill In-charge", manager: "GM – Production",
    kras: [
      { kra: "Production", kpi: "Production target achievement", unit: "%", target: 100, actual: 97, trend: [94, 95, 96, 96, 97, 97] },
      { kra: "Production", kpi: "Planned vs actual output", unit: "%", target: 100, actual: 96.5, trend: [93, 95, 95, 96, 96, 97] },
    ],
    pending: [],
  },
  {
    id: "SP-1064", name: "Sandeep Rao", dept: "Procurement", role: "Purchase Executive – Raw Material", manager: "Head – Procurement",
    kras: [
      { kra: "Procurement", kpi: "Material availability against requirement", unit: "%", target: 100, actual: 90, trend: [96, 95, 93, 92, 91, 90] },
      { kra: "Procurement", kpi: "PO turnaround (days)", unit: "days", target: 2.5, actual: 2.9, lowerIsBetter: true, trend: [90, 88, 87, 86, 86, 86] },
    ],
    pending: ["Raise PO for coal rake", "Confirm iron ore delivery schedule"],
  },
  {
    id: "SP-1255", name: "Pooja Nair", dept: "Sales", role: "Key Account Manager", manager: "CMO",
    kras: [
      { kra: "Sales", kpi: "Product-wise sales (TMT)", unit: "MT", target: 4200, actual: 4130, trend: [95, 96, 97, 97, 98, 98] },
      { kra: "Sales", kpi: "Order fulfilment", unit: "%", target: 98, actual: 97.1, trend: [94, 95, 96, 97, 98, 99] },
    ],
    pending: ["Review pending quotation for Eastern Structurals"],
  },
];

export const kpisSeed: Kpi[] = [
  { id: "K01", dept: "Production", name: "Planned versus actual output", definition: "Actual MT produced ÷ planned MT for the period", unit: "%", target: "Sample: 100", weight: 25, frequency: "Daily", source: "PPC engine", status: "Proposed" },
  { id: "K02", dept: "Production", name: "Production target achievement", definition: "Month-to-date output ÷ pro-rata monthly target", unit: "%", target: "Sample: 100", weight: 25, frequency: "Daily", source: "SAP", status: "Proposed" },
  { id: "K03", dept: "Production", name: "Material consumption performance", definition: "Actual consumption ÷ configured consumption norm", unit: "%", target: "Sample: 100", weight: 25, frequency: "Weekly", source: "SAP", status: "Draft" },
  { id: "K04", dept: "Production", name: "Production variance", definition: "Planned minus actual output, MT/day", unit: "MT", target: "Sample: ≤ 40", weight: 25, frequency: "Daily", source: "PPC engine", status: "Proposed" },
  { id: "K05", dept: "Procurement", name: "Material availability against requirement", definition: "Materials with coverage ≥ lead time ÷ total materials", unit: "%", target: "Sample: 100", weight: 30, frequency: "Daily", source: "PPC engine", status: "Proposed" },
  { id: "K06", dept: "Procurement", name: "Purchase order turnaround", definition: "Days from requirement alert to PO release", unit: "days", target: "Sample: ≤ 2.5", weight: 25, frequency: "Weekly", source: "SAP", status: "Draft" },
  { id: "K07", dept: "Procurement", name: "Delivery within required timeline", definition: "POs received on/before required-by date ÷ POs due", unit: "%", target: "Sample: ≥ 95", weight: 25, frequency: "Weekly", source: "SAP", status: "Proposed" },
  { id: "K08", dept: "Procurement", name: "Procurement pending actions", definition: "Open recommendations awaiting action beyond 24 hrs", unit: "no.", target: "Sample: ≤ 5", weight: 20, frequency: "Daily", source: "PPC engine", status: "Proposed" },
  { id: "K09", dept: "Sales", name: "Sales target achievement", definition: "Dispatched MT ÷ monthly sales target", unit: "%", target: "Sample: 100", weight: 30, frequency: "Monthly", source: "SAP", status: "Proposed" },
  { id: "K10", dept: "Sales", name: "Order fulfilment", definition: "Order lines delivered in full and on time", unit: "%", target: "Sample: ≥ 98", weight: 30, frequency: "Weekly", source: "SAP", status: "Draft" },
  { id: "K11", dept: "Sales", name: "Product-wise sales", definition: "Dispatched MT by product category", unit: "MT", target: "Sample: per product", weight: 20, frequency: "Monthly", source: "SAP", status: "Proposed" },
  { id: "K12", dept: "Sales", name: "Customer order performance", definition: "Repeat-order rate for active customers", unit: "%", target: "Sample: ≥ 95", weight: 20, frequency: "Monthly", source: "SAP", status: "Proposed" },
];

export const kraDefinitions: { kra: string; description: string; kpis: number | null }[] = [
  { kra: "Production", description: "Output against plan, consumption norms and variance", kpis: 4 },
  { kra: "Procurement", description: "Material availability, PO turnaround and delivery", kpis: 4 },
  { kra: "Sales", description: "Target achievement, fulfilment and customer performance", kpis: 4 },
  { kra: "Stores", description: "KPIs to be finalised with department heads during discovery", kpis: null },
  { kra: "Logistics", description: "KPIs to be finalised with department heads during discovery", kpis: null },
  { kra: "Other agreed operational roles", description: "KPIs to be finalised with department heads during discovery", kpis: null },
];

export const sapTxnsSeed: SapTxn[] = [
  { id: "T01", type: "Purchase order", ref: "PO-4500117", dept: "Procurement", date: "2026-12-02", employeeId: "SP-1064" },
  { id: "T02", type: "Purchase order", ref: "PO-4500121", dept: "Procurement", date: "2026-12-04", employeeId: "SP-1042" },
  { id: "T03", type: "Purchase order", ref: "PO-4500124", dept: "Procurement", date: "2026-12-06" },
  { id: "T04", type: "GRN", ref: "GRN-55812", dept: "Stores", date: "2026-12-09", employeeId: "SP-1168" },
  { id: "T05", type: "GRN", ref: "GRN-55814", dept: "Stores", date: "2026-12-09", employeeId: "SP-1168" },
  { id: "T06", type: "Production record", ref: "PRD-SMS-1208-A", dept: "Production", date: "2026-12-08", employeeId: "SP-1107" },
  { id: "T07", type: "Production record", ref: "PRD-RM-1208-B", dept: "Production", date: "2026-12-08", employeeId: "SP-1089" },
  { id: "T08", type: "Production record", ref: "PRD-DRI-1208-A", dept: "Production", date: "2026-12-08" },
  { id: "T09", type: "Sales order", ref: "SO-7001882", dept: "Sales", date: "2026-12-05", employeeId: "SP-1213" },
  { id: "T10", type: "Sales order", ref: "SO-7001893", dept: "Sales", date: "2026-12-07", employeeId: "SP-1255" },
  { id: "T11", type: "Dispatch", ref: "DSP-88127", dept: "Logistics", date: "2026-12-09", employeeId: "SP-1231" },
  { id: "T12", type: "Dispatch", ref: "DSP-88130", dept: "Logistics", date: "2026-12-09" },
  { id: "T13", type: "Stock transfer", ref: "STO-90412", dept: "Stores", date: "2026-12-08" },
  { id: "T14", type: "Purchase order", ref: "PO-4500129", dept: "Procurement", date: "2026-12-08", employeeId: "SP-1042" },
];

export const mappingSeed: MappingRule[] = [
  { employeeId: "SP-1042", txnTypes: ["Purchase order", "GRN"], process: "Raw-material purchase (non-ferrous & consumables)", metrics: ["PO turnaround", "Delivery within timeline"], validated: true },
  { employeeId: "SP-1064", txnTypes: ["Purchase order"], process: "Raw-material purchase (ore, coal, scrap)", metrics: ["Material availability", "PO turnaround"], validated: true },
  { employeeId: "SP-1107", txnTypes: ["Production record"], process: "Steel melting shop operations", metrics: ["Planned vs actual output", "Production variance"], validated: false },
  { employeeId: "SP-1089", txnTypes: ["Production record"], process: "Rolling mill operations", metrics: ["Target achievement"], validated: true },
  { employeeId: "SP-1213", txnTypes: ["Sales order"], process: "Regional sales – West & North", metrics: ["Order fulfilment", "Sales target"], validated: true },
  { employeeId: "SP-1255", txnTypes: ["Sales order"], process: "Key accounts – infrastructure", metrics: ["Product-wise sales", "Order fulfilment"], validated: false },
  { employeeId: "SP-1168", txnTypes: ["GRN", "Stock transfer"], process: "Stores receipt & stock accuracy", metrics: ["GRN timeliness", "Stock accuracy"], validated: true },
  { employeeId: "SP-1231", txnTypes: ["Dispatch"], process: "Outbound dispatch coordination", metrics: ["On-time dispatch", "Variance closures"], validated: false },
];

// ---------------------------------------------------------------- Audit checker
const mkChecks = (overrides: Partial<Record<string, { result: "pass" | "warn" | "fail"; detail: string }>> = {}) => {
  const base = [
    { check: "Supplier name and GSTIN", docs: "PO vs Invoice", detail: "Name and GSTIN match" },
    { check: "Invoice number and PO reference", docs: "Invoice vs PO", detail: "PO reference present on invoice" },
    { check: "Material description and grade", docs: "PO vs Invoice vs GRN", detail: "Descriptions consistent" },
    { check: "Quantity and weight", docs: "PO vs GRN vs LR", detail: "Within tolerance" },
    { check: "Unit rate and total value", docs: "PO vs Invoice", detail: "Rate and value match PO" },
    { check: "GST and taxes", docs: "Invoice vs GST rules", detail: "Tax computed correctly" },
    { check: "Vehicle number and transport details", docs: "LR vs GRN", detail: "Vehicle number matches" },
    { check: "Duplicate invoice identification", docs: "Invoice history", detail: "No earlier invoice with same number/value" },
    { check: "Missing documentation", docs: "Document checklist", detail: "All mandatory documents attached" },
  ];
  return base.map((b) => ({ ...b, result: "pass" as const, ...(overrides[b.check] ?? {}) }));
};

export const auditSeed: AuditDoc[] = [
  {
    ref: "INV-2024-0412", side: "Purchase", party: "Bharuch Scrap & Metals Co", mismatch: "Quantity mismatch", discrepancy: "-2.4 MT", status: "REVIEW", reviewer: "Purchase team",
    checks: mkChecks({ "Quantity and weight": { result: "warn", detail: "Invoice 29.0 MT vs GRN 26.6 MT vs LR 26.7 MT" } }),
  },
  {
    ref: "INV-2024-0387", side: "Purchase", party: "Kutch Minerals Pvt Ltd", mismatch: "Rate mismatch", discrepancy: "+₹850/MT", status: "CRITICAL", reviewer: "Finance controller",
    checks: mkChecks({
      "Unit rate and total value": { result: "fail", detail: "Invoice rate ₹850/MT above PO rate; total value overstated" },
      "GST and taxes": { result: "warn", detail: "GST recomputed on higher base value" },
    }),
  },
  {
    ref: "INV-2024-0401", side: "Purchase", party: "Saurashtra Coal Traders", mismatch: "Duplicate invoice", discrepancy: "Matches INV-2024-0298", status: "CRITICAL", reviewer: "Finance controller",
    checks: mkChecks({ "Duplicate invoice identification": { result: "fail", detail: "Same supplier, amount and PO as INV-2024-0298 (paid)" } }),
  },
  {
    ref: "INV-2024-0415", side: "Purchase", party: "Western Dolomite Industries", mismatch: "None", discrepancy: "—", status: "MATCH", reviewer: "Purchase team",
    checks: mkChecks(),
  },
  {
    ref: "SINV-2024-1188", side: "Sales", party: "Apex Infratech Ltd", mismatch: "Dispatch quantity", discrepancy: "+0.6 MT vs SO", status: "REVIEW", reviewer: "Sales ops",
    checks: [
      { check: "Sales order vs sales invoice", docs: "SO vs Sales invoice", result: "pass", detail: "Value and terms match" },
      { check: "Order quantity vs dispatch quantity", docs: "SO vs Dispatch", result: "warn", detail: "Dispatched 24.6 MT against 24.0 MT ordered" },
      { check: "Product grade and specifications", docs: "SO vs Mill test cert.", result: "pass", detail: "Fe 550D 16 mm confirmed" },
      { check: "Gate pass and supporting documents", docs: "Gate pass checklist", result: "pass", detail: "Gate pass issued" },
    ],
  },
];

// ---------------------------------------------------------------- CRR
const hist = (c: string) => [{ at: "2026-11-24", text: `Last order recorded in SAP – ${c}` }];
type Row = [string, string, string, number, number, CrrCustomer["status"], string, boolean, CrrCustomer["channel"]];
const crrRows: Row[] = [
  ["Apex Infratech Ltd", "TMT", "Fe 550D (12mm, 16mm)", 38, 3, "Follow-up Sent", "R. Sharma", true, "WhatsApp"],
  ["Kolkata Builders Corp", "Billets", "MS 100×100 mm", 42, -2, "Interested", "A. Sen", true, "Email"],
  ["Eastern Structurals", "TMT", "Fe 500D (20mm, 25mm)", 35, 5, "Pending Quote", "V. Kumar", false, "WhatsApp"],
  ["Gujarat Shelters Pvt Ltd", "TMT", "Fe 500D (10mm, 12mm)", 30, 1, "Follow-up Due", "R. Sharma", true, "WhatsApp"],
  ["Sundaram Constructions", "TMT", "Fe 550D (16mm)", 45, -1, "Interested", "A. Sen", true, "Voice"],
  ["Narmada Hardware", "Binding wire", "20 gauge", 28, 4, "Not contacted", "V. Kumar", false, "WhatsApp"],
  ["Deccan Infra Projects", "TMT", "Fe 550D (25mm, 32mm)", 50, 6, "Pending Quote", "R. Sharma", false, "Email"],
  ["Western Alloys", "Sponge iron", "Lump 5–20 mm", 21, 2, "Follow-up Sent", "A. Sen", true, "Email"],
  ["Rajputana Steel Traders", "TMT", "Fe 500D (8mm, 10mm)", 33, 7, "Interested", "V. Kumar", true, "WhatsApp"],
  ["Konkan Builders", "TMT", "Fe 500D (12mm)", 40, 3, "Follow-up Due", "R. Sharma", true, "WhatsApp"],
  ["Malwa Infrastructure", "Billets", "MS 130×130 mm", 36, -3, "Follow-up Due", "A. Sen", true, "Email"],
  ["Himalaya Rebar Co.", "TMT", "Fe 550D (20mm)", 44, 8, "Interested", "V. Kumar", false, "WhatsApp"],
  ["Coastal Projects Ltd", "TMT", "Fe 500D (16mm, 20mm)", 37, 5, "Pending Quote", "R. Sharma", true, "WhatsApp"],
  ["Bharat Precast", "TMT", "Fe 500D (10mm)", 26, 2, "Interested", "A. Sen", true, "Email"],
  ["Pinnacle Realty", "TMT", "Fe 550D (12mm, 16mm)", 41, 9, "Follow-up Sent", "V. Kumar", false, "WhatsApp"],
  ["Saurashtra Cement Works", "Binding wire", "18 gauge", 30, 6, "Not contacted", "R. Sharma", false, "Email"],
  ["Triveni Fabricators", "Billets", "MS 100×100 mm", 34, 4, "Pending Quote", "A. Sen", true, "WhatsApp"],
  ["Vindhya Developers", "TMT", "Fe 500D (12mm, 25mm)", 48, 10, "Interested", "V. Kumar", false, "WhatsApp"],
  ["Marwar Roadways Pvt Ltd", "TMT", "Fe 550D (25mm)", 39, 3, "Follow-up Due", "R. Sharma", true, "Voice"],
  ["Kalinga Structures", "TMT", "Fe 500D (16mm)", 43, 7, "Interested", "A. Sen", false, "Email"],
  ["Ahmedabad Metro Vendor 3", "TMT", "Fe 550D (32mm)", 55, 11, "Interested", "V. Kumar", true, "Email"],
  ["Surat Textile Parks", "TMT", "Fe 500D (10mm, 12mm)", 32, 5, "Follow-up Sent", "R. Sharma", false, "WhatsApp"],
  ["Nashik Housing Society", "TMT", "Fe 500D (8mm)", 29, 6, "Pending Quote", "A. Sen", false, "WhatsApp"],
  ["Udaipur Hospitality", "TMT", "Fe 550D (12mm)", 46, 8, "Follow-up Sent", "V. Kumar", true, "Email"],
  ["Pune Infratech", "Billets", "MS 130×130 mm", 31, 4, "Pending Quote", "R. Sharma", false, "Email"],
  ["Indore Builders Guild", "TMT", "Fe 500D (20mm)", 37, 9, "Interested", "A. Sen", false, "WhatsApp"],
  ["Jaipur Elevated Corridor JV", "TMT", "Fe 550D (25mm, 32mm)", 52, 12, "Follow-up Due", "V. Kumar", false, "Email"],
  ["Bhopal Smart Projects", "TMT", "Fe 500D (12mm, 16mm)", 36, 7, "Not contacted", "R. Sharma", false, "WhatsApp"],
  ["Mehsana Agro Structures", "TMT", "Fe 500D (10mm, 16mm)", 34, 14, "Not contacted", "A. Sen", false, "WhatsApp"],
  ["Rajkot Engineering Works", "Billets", "MS 100×100 mm", 38, -4, "Follow-up Due", "V. Kumar", true, "Email"],
  ["Anand Dairy Constructions", "TMT", "Fe 500D (12mm)", 41, 13, "Not contacted", "R. Sharma", false, "WhatsApp"],
  ["Vadodara Smart Habitat", "TMT", "Fe 550D (16mm, 20mm)", 44, 2, "Follow-up Sent", "A. Sen", true, "Email"],
  ["Porbandar Port Contractors", "TMT", "Fe 550D (25mm, 32mm)", 47, 6, "Interested", "V. Kumar", false, "WhatsApp"],
  ["Bhuj Rural Housing JV", "TMT", "Fe 500D (8mm, 10mm)", 31, 9, "Pending Quote", "R. Sharma", false, "WhatsApp"],
  ["Silvassa Industrial Park", "Billets", "MS 130×130 mm", 29, 3, "Follow-up Due", "A. Sen", true, "Email"],
  ["Valsad Builders Association", "TMT", "Fe 500D (12mm, 16mm)", 36, 11, "Not contacted", "V. Kumar", false, "WhatsApp"],
  ["Nadiad Precast Works", "TMT", "Fe 500D (10mm)", 27, -1, "Interested", "R. Sharma", true, "Voice"],
  ["Gandhinagar Capital Works", "TMT", "Fe 550D (20mm, 25mm)", 49, 8, "Quoted", "A. Sen", false, "Email"],
  ["Morbi Ceramic Cluster", "Binding wire", "20 gauge", 25, 5, "Follow-up Sent", "V. Kumar", false, "WhatsApp"],
  ["Jamnagar Refinery Vendors", "TMT", "Fe 550D (16mm, 25mm)", 42, 4, "Pending Quote", "R. Sharma", true, "WhatsApp"],
];
export const crrSeed: CrrCustomer[] = crrRows.map((r, i) => ({
  id: `C${String(i + 1).padStart(3, "0")}`,
  name: r[0], product: r[1], grade: r[2],
  // derived so that "expected reorder" (last order + cycle) agrees with the days-to-reorder above
  lastOrder: new Date(Date.UTC(2026, 11, 9) + (r[4] - r[3]) * 864e5).toISOString().slice(0, 10),
  cycleDays: r[3], daysToReorder: r[4], status: r[5], salesperson: r[6], followUpToday: r[7], channel: r[8],
  history: hist(`${r[1]} ${r[2]}`),
}));
export const crrInactive = [
  { name: "Aravali Constructions", lastOrder: "2026-07-18", note: "No order for 143 days (usual cycle 40)" },
  { name: "Mahi River Bridge JV", lastOrder: "2026-08-02", note: "Order size down 55% over last 3 orders" },
  { name: "Thar Rebar Mart", lastOrder: "2026-06-30", note: "No order for 162 days (usual cycle 35)" },
];

export const faqs = [
  { q: "Which TMT grades do you supply?", a: "SPSIL supplies Fe 500D and Fe 550D TMT bars manufactured to IS 1786 (predefined product answer).", escalate: false },
  { q: "What sizes are available in Fe 550D?", a: "Standard sizes 8 mm to 32 mm (predefined product answer — availability confirmed by sales).", escalate: false },
  { q: "What is the status of my quotation?", a: "Basic status only: 'Pending – awaiting salesperson pricing' or 'Sent on <date>'.", escalate: false },
  { q: "Can you reduce the rate by ₹1,500 per MT?", a: "Escalated to the assigned salesperson. AI does not discuss or commit pricing.", escalate: true },
  { q: "What will be the price of 16 mm bars today?", a: "Escalated to the assigned salesperson. AI never determines or communicates binding steel prices.", escalate: true },
];

// ---------------------------------------------------------------- Platform
export const connectorsSeed: Connector[] = [
  { id: "sap", name: "SAP", feeds: "Production, orders, inventory, procurement, scrap & power data", mode: "Read-only (APIs / standard reports / structured extracts)", refresh: "Set after assessment", status: "Assessment pending", records: 0 },
  { id: "keka", name: "Keka", feeds: "Employee master, department & role information", mode: "Read access (write needs confirmation)", refresh: "Daily (proposed)", status: "Assessment pending", records: 0 },
  { id: "wb", name: "Weighbridge & Barcode", feeds: "Vehicle and weight records, barcode-linked dispatch records", mode: "Read-only", refresh: "Near real-time (subject to feasibility)", status: "Assessment pending", records: 0 },
  { id: "msg", name: "Email & Messaging", feeds: "Approved communications feed (WhatsApp, email, optional voice)", mode: "Outbound approved templates", refresh: "Event driven", status: "Assessment pending", records: 0 },
  { id: "hist", name: "Historical production records", feeds: "Baseline and planning validation", mode: "One-time structured load", refresh: "One-time", status: "Assessment pending", records: 0 },
];

export const checklistSeed: ChecklistItem[] = [
  { id: "D01", data: "Monthly and historical sales targets", purpose: "Demand planning", owner: "Sales / CMO office", status: "Requested" },
  { id: "D02", data: "SKU and product master", purpose: "Grade, size and product mapping", owner: "Sales ops", status: "Partially received" },
  { id: "D03", data: "Production process flow", purpose: "Mapping DRI, SMS, billets and rolling", owner: "Plant head", status: "Not requested" },
  { id: "D04", data: "Yield and consumption norms", purpose: "Production and raw-material calculations", owner: "Plant head", status: "Not requested" },
  { id: "D05", data: "Historical production data", purpose: "Baseline and planning validation", owner: "Production", status: "Requested" },
  { id: "D06", data: "Furnace count and capacity", purpose: "Capacity planning", owner: "Maintenance", status: "Not requested" },
  { id: "D07", data: "Production per heat and heat cycle", purpose: "Scheduling recommendations", owner: "SMS in-charge", status: "Not requested" },
  { id: "D08", data: "Boiler and power capacity", purpose: "Utility planning", owner: "Power plant head", status: "Not requested" },
  { id: "D09", data: "Raw-material master and stock", purpose: "Material availability", owner: "Stores", status: "Partially received" },
  { id: "D10", data: "Historical consumption", purpose: "Requirement calculation", owner: "Stores", status: "Requested" },
  { id: "D11", data: "Open purchase orders and lead times", purpose: "Procurement alerts", owner: "Procurement", status: "Requested" },
  { id: "D12", data: "Scrap and power consumption", purpose: "Relevant operational indicators", owner: "Power plant head", status: "Not requested" },
  { id: "D13", data: "Employee and department master", purpose: "KRA/KPI structure", owner: "HR", status: "Partially received" },
  { id: "D14", data: "Employee transaction responsibility mapping", purpose: "Employee-level performance calculation", owner: "Department heads", status: "Not requested" },
  { id: "D15", data: "Keka integration access", purpose: "Employee information", owner: "HR / IT", status: "Not requested" },
  { id: "D16", data: "Weighbridge and barcode records", purpose: "Quantity and weight verification", owner: "Logistics / IT", status: "Not requested" },
];

export const phases: Phase[] = [
  { id: "P1", name: "Phase 1 — Discovery & Blueprint", minWeeks: 2, maxWeeks: 2, startOffsetWeeks: 0, items: ["Process mapping", "SAP access and report assessment", "Production norms validation", "Data mapping", "HR KRA/KPI framework"] },
  { id: "P2", name: "Phase 2 — SAP Data Foundation", minWeeks: 2, maxWeeks: 3, startOffsetWeeks: 2, items: ["Data connectivity", "Historical data extraction", "SKU and material mapping", "Employee mapping foundation"] },
  { id: "P3", name: "Phase 3 — PPC Engine", minWeeks: 4, maxWeeks: 5, startOffsetWeeks: 4, items: ["Sales-target-to-production calculations", "Raw-material planning", "Procurement alerts", "Capacity planning", "Production plan versus actual"] },
  { id: "P4", name: "Phase 4 — HR Performance Management", minWeeks: 3, maxWeeks: 4, startOffsetWeeks: 6, overlap: true, items: ["KRA/KPI setup", "SAP transaction attribution", "Keka employee data integration where supported", "Scorecards and dashboards"] },
  { id: "P5", name: "Phase 5 — UAT & Go-Live", minWeeks: 2, maxWeeks: 3, startOffsetWeeks: 10, items: ["Business validation", "Corrections", "Training", "Production deployment"] },
];

export const nextSteps = [
  "SPSIL management reviews the revised PPC and HR proposal",
  "Confirm priority scope and commercial alignment",
  "Execute mutual NDA",
  "Nominate business and technical representatives",
  "Share initial sample SKU, production, raw-material and employee-mapping information",
  "Conduct detailed SAP and process discovery",
  "Approve the final implementation blueprint and initiate the project",
];

export const ppcOutcomes = [
  "Better sales-to-production alignment",
  "Improved visibility into raw-material requirements",
  "Earlier procurement alerts",
  "Production plan versus actual visibility",
  "Capacity constraint identification",
  "Reduced manual coordination and spreadsheet dependency",
];
export const hrOutcomes = [
  "Employee-level target versus actual performance",
  "Better attribution of business transactions",
  "Clear department-level accountability",
  "Automated KPI calculation wherever source data allows",
  "Improved management review visibility",
];
