export type Role = "management" | "ppc" | "purchase" | "hr" | "sales" | "finance" | "depthead";

export type Severity = "Critical" | "High" | "Medium" | "Low";
export type CoverageAlert = "Normal" | "Monitor" | "Reorder" | "Critical";

export interface Product {
  id: string;
  name: string;
  unit: "MT";
  target: number; // monthly sales target
  basis: string;
}

export interface Norms {
  /** MT of TMT out of 1 MT billet fed to the rolling mill */
  rollingYield: number;
  /** MT of billet out of 1 MT liquid steel */
  smsYield: number;
  /** MT of DRI charged per MT liquid steel */
  driPerSteel: number;
}

export interface Capacities {
  rollingMill: number;
  sms: number; // liquid steel / month
  dri: number;
}

export interface DailyActual {
  date: string;
  tmt: number;
  billet: number;
  dri: number;
}

export interface Material {
  id: string;
  name: string;
  unit: string;
  stock: number;
  reserved: number;
  dailyReq: number;
  safety: number;
  leadDays: number;
  source: string;
}

export interface PurchaseOrder {
  id: string;
  materialId: string;
  supplier: string;
  qty: number;
  orderedOn: string;
  expected: string;
  status: "On time" | "Delayed" | "Awaiting approval";
}

export type ProcStage = "Requirement calculated" | "Alert generated" | "Recommendation prepared" | "Approved" | "Rejected";

export interface ProcurementAction {
  id: string;
  materialId: string;
  stage: ProcStage;
  vendor?: string;
  decidedBy?: string;
  decidedOn?: string;
  note?: string;
}

export interface WeighRecord {
  id: string;
  vehicle: string;
  direction: "Inbound" | "Outbound";
  material: string;
  party: string;
  barcodeDoc: string;
  sapRef: string;
  expectedMt: number;
  grossMt?: number;
  tareMt?: number;
  step: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  channel: "Weighbridge system" | "WhatsApp slip";
  gateTime: string;
  cleared?: boolean;
  clearedBy?: string;
  clearNote?: string;
}

export interface Employee {
  id: string;
  name: string;
  dept: string;
  role: string;
  manager: string;
  kras: EmployeeKra[];
  pending: string[];
}

export interface EmployeeKra {
  kra: string;
  kpi: string;
  unit: string;
  target: number;
  actual: number;
  lowerIsBetter?: boolean;
  trend: number[]; // last six months achievement %
}

export interface Kpi {
  id: string;
  dept: string;
  name: string;
  definition: string;
  unit: string;
  target: string;
  weight: number;
  frequency: "Daily" | "Weekly" | "Monthly";
  source: "SAP" | "PPC engine" | "Weighbridge" | "Keka" | "Manual";
  status: "Proposed" | "Draft" | "Agreed";
}

export interface SapTxn {
  id: string;
  type: "Purchase order" | "GRN" | "Production record" | "Sales order" | "Dispatch" | "Stock transfer";
  ref: string;
  dept: string;
  date: string;
  employeeId?: string;
}

export interface MappingRule {
  employeeId: string;
  txnTypes: string[];
  process: string;
  metrics: string[];
  validated: boolean;
}

export interface AuditDoc {
  ref: string;
  side: "Purchase" | "Sales";
  party: string;
  mismatch: string;
  discrepancy: string;
  status: "MATCH" | "REVIEW" | "CRITICAL";
  reviewer: string;
  decision?: "Approved" | "Rejected";
  checks: { check: string; docs: string; result: "pass" | "warn" | "fail"; detail: string }[];
}

export interface CrrCustomer {
  id: string;
  name: string;
  product: string;
  grade: string;
  lastOrder: string;
  cycleDays: number;
  daysToReorder: number; // negative = overdue
  status: "Not contacted" | "Follow-up Due" | "Follow-up Sent" | "Interested" | "Pending Quote" | "Quoted";
  salesperson: string;
  followUpToday: boolean;
  channel: "WhatsApp" | "Email" | "Voice";
  history: { at: string; text: string }[];
}

export interface Connector {
  id: string;
  name: string;
  feeds: string;
  mode: string;
  refresh: string;
  status: "Assessment pending" | "Sample feed" | "Connected (demo)";
  records: number;
  lastSync?: string;
}

export interface ChecklistItem {
  id: string;
  data: string;
  purpose: string;
  owner: string;
  status: "Not requested" | "Requested" | "Partially received" | "Received" | "Validated";
}

export interface Phase {
  id: string;
  name: string;
  minWeeks: number;
  maxWeeks: number;
  startOffsetWeeks: number;
  items: string[];
  overlap?: boolean;
}
