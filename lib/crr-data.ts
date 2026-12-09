// Derived CRR sample data: predictions and outreach journeys built from the customer seed.
// Shapes follow the ZV CRR reference module (crr_predictions / crr_outreach) and map to future Supabase tables.
import { crrSeed } from "./data";
import { TODAY } from "./format";
import type { CrrCustomer } from "./types";

export type Tier = "A" | "B" | "C" | "D";
export type Trend = "strongly_rising" | "rising" | "stable" | "falling" | "strongly_falling" | "volatile";
export type AlertType = "reactivation" | "reminder" | "restock" | "liquidation" | "monitor";
export type Confidence = "High" | "Medium" | "Low";

export interface Prediction {
  id: string;
  party: string;
  product: string;
  alert: AlertType;
  tier: Tier;
  cumulativeMt: number;
  trend: Trend;
  cadenceDays: number;
  lastOrderMonth: string;
  lastOrderQty: number;
  avgMonthly: number;
  predictedDate: string; // ISO
  predictedQty: number;
  confidence: Confidence;
  reasoning: string;
  action: string;
  salesperson: string;
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addD = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const trends: Trend[] = ["rising", "stable", "strongly_rising", "falling", "stable", "volatile", "rising", "strongly_falling", "stable", "rising"];
const trendWord: Record<Trend, string> = { strongly_rising: "strongly rising (>1.2x)", rising: "rising (1.05–1.2x)", stable: "stable", falling: "falling", strongly_falling: "strongly falling (<0.8x)", volatile: "volatile (high variation across recent orders)" };

export const tierOf = (mt: number): Tier => (mt > 3000 ? "A" : mt >= 1000 ? "B" : mt >= 200 ? "C" : "D");

export function buildPrediction(c: CrrCustomer, i: number): Prediction {
  const cum = 150 + ((i * 613) % 4300);
  const tier = tierOf(cum);
  const trend = trends[(i * 3 + 1) % trends.length];
  const avg = Math.round(cum / (12 + (i % 7)));
  const factor = { strongly_rising: 1.25, rising: 1.1, stable: 1, falling: 0.92, strongly_falling: 0.75, volatile: 1.05 }[trend];
  const lastQty = Math.round((avg * (0.9 + ((i * 7) % 5) / 10)) / 5) * 5 || 5;
  const qty = Math.max(5, Math.round((avg * factor) / 5) * 5);
  const overdue = c.daysToReorder < 0;
  // Overdue customers: today + half of the usual gap, so the date is always in the future
  const date = overdue ? addD(TODAY, Math.round(c.cycleDays / 2)) : addD(TODAY, c.daysToReorder);
  const alert: AlertType = overdue ? "reactivation"
    : trend === "falling" || trend === "strongly_falling" ? "liquidation"
    : (trend === "rising" || trend === "strongly_rising") && (tier === "A" || tier === "B") ? "restock"
    : c.daysToReorder <= 14 ? "reminder" : "monitor";
  const confidence: Confidence = trend === "volatile" ? "Low" : cum < 500 || overdue ? "Medium" : "High";
  const reasoning = `${c.name} has ordered ${cum.toLocaleString("en-IN")} MT in total (Tier ${tier}) with an average cycle of about ${c.cycleDays} days. Order volume is ${trendWord[trend]}. ${overdue ? `The customer is ${-c.daysToReorder} day${-c.daysToReorder === 1 ? "" : "s"} past the expected reorder point, so the next date is set to half the usual gap from today.` : `Next order expected ${c.daysToReorder} day${c.daysToReorder === 1 ? "" : "s"} from today (last order + average gap, adjusted for trend).`}`;
  const action = {
    reactivation: `Reach out now. The usual cycle has lapsed. Ask about current requirement for ${c.product} (${c.grade}) and offer a call from ${c.salesperson}.`,
    reminder: `Send a reorder reminder for ${c.product} (${c.grade}) and capture the requirement for about ${qty} MT.`,
    restock: `Demand is rising. Prompt for a larger order of about ${qty} MT and confirm delivery window early.`,
    liquidation: `Volume is declining. Check for service or price concerns; ${c.salesperson} to review the account.`,
    monitor: `Normal cycle. No outreach yet. Monitor until the reminder window opens.`,
  }[alert];
  return {
    id: c.id, party: c.name, product: `${c.product} · ${c.grade}`, alert, tier, cumulativeMt: cum, trend, cadenceDays: c.cycleDays,
    lastOrderMonth: new Date(c.lastOrder).toLocaleDateString("en-IN", { month: "short", year: "numeric" }), lastOrderQty: lastQty, avgMonthly: avg,
    predictedDate: iso(date), predictedQty: qty, confidence, reasoning, action, salesperson: c.salesperson,
  };
}

// ----------------------------------------------------------------- outreach journey
export type StepChannel = "WhatsApp" | "Voice" | "Email";
export interface StepDef { n: number; day: number; channel: StepChannel; label: string }
export const journey: StepDef[] = [
  { n: 1, day: 0, channel: "WhatsApp", label: "WhatsApp 1 · reorder reminder" },
  { n: 2, day: 2, channel: "WhatsApp", label: "WhatsApp 2 · follow-up" },
  { n: 3, day: 3, channel: "Voice", label: "Voice call 1 (optional module)" },
  { n: 4, day: 5, channel: "Email", label: "Email 1 · summary and options" },
  { n: 5, day: 7, channel: "Voice", label: "Voice call 2 (optional module)" },
];

export interface StepRun { step: StepDef; at: string | null; status: string | null; sentiment?: string; note?: string }
export interface Outreach {
  id: string;
  party: string;
  contact: string;
  phone: string;
  start: string;
  stepsDone: number;
  steps: StepRun[];
  responded: boolean;
  responseChannel?: StepChannel;
  responseText?: string;
  stopped: boolean;
  status: "Not started" | "In progress" | "Responded" | "Stopped" | "Completed";
}

const contacts = ["Procurement desk", "Purchase manager", "Site engineer", "Accounts head", "Owner"];
const replies = ["Yes, please share the rate for 16mm. Need about 20 MT next week.", "We are checking stock at site, will confirm in two days.", "Send quotation on email. Delivery needed by 20th.", "Interested. Can you do Fe 550D in 25mm?", "Please call tomorrow morning."];

export function buildOutreach(c: CrrCustomer, p: Prediction, i: number, extra = 0, stopped = false): Outreach {
  const responded = c.status === "Interested" || c.status === "Pending Quote" || c.status === "Quoted";
  const notStarted = c.status === "Not contacted";
  const start = addD(new Date(p.predictedDate), -(c.daysToReorder < 0 ? Math.round(c.cycleDays / 2) + 4 : 9));
  const since = Math.round((TODAY.getTime() - start.getTime()) / 86400000);
  let done = notStarted ? 0 : journey.filter((s) => s.day <= since).length;
  if (c.status === "Follow-up Sent") done = Math.max(done, 1);
  if (c.status === "Follow-up Due") done = Math.min(done, 1);
  if (responded) done = Math.max(2, Math.min(done || 2, 4));
  done = Math.min(journey.length, done + extra);
  const steps: StepRun[] = journey.map((s, k) => {
    if (k >= done) return { step: s, at: null, status: null };
    const at = new Date(addD(start, s.day)); at.setHours(10 + (i + k) % 6, (i * 17 + k * 11) % 60);
    const r = (i + k) % 4;
    if (s.channel === "Voice") return { step: s, at: at.toISOString(), status: r === 0 ? "No answer" : r === 1 ? "Voicemail" : "Answered", sentiment: r > 1 ? (r === 2 ? "Positive" : "Neutral") : undefined, note: r > 1 ? "Customer will confirm quantity after site review" : undefined };
    if (s.channel === "Email") return { step: s, at: at.toISOString(), status: r === 3 ? "Opened" : "Sent" };
    return { step: s, at: at.toISOString(), status: r === 0 ? "Delivered" : "Read" };
  });
  const respStep = responded ? steps.find((s) => s.at && s.step.channel !== "Voice") : undefined;
  const isResp = responded;
  const status: Outreach["status"] = notStarted && done === 0 ? "Not started" : stopped ? "Stopped" : isResp ? "Responded" : done >= journey.length ? "Completed" : "In progress";
  return {
    id: c.id, party: c.name, contact: contacts[i % contacts.length], phone: `+91 98${String(10000000 + ((i * 7919) % 89999999)).slice(0, 8)}`,
    start: iso(start), stepsDone: done, steps, responded: isResp, responseChannel: respStep?.step.channel, responseText: isResp ? replies[i % replies.length] : undefined, stopped, status,
  };
}

export const customersSeed = crrSeed;
