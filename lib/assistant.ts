// SPSIL assistant: a small retrieval engine over (a) a knowledge base written from the proposal and (b) the same
// period-aware data the pages use. Pure and role-scoped. Swap `answer()` for an LLM call + Supabase queries later;
// the UI only depends on the Reply shape.
import { canOpen, exceptionsFor } from "./access";
import { faqs, materials, purchaseOrders, phases } from "./data";
import { empScore, employees, monthsIn, status } from "./hr";
import { NOW, customers, dayDiff, leadsSeed, orders, salespeople } from "./history";
import { lakh, prodStats, salesStats, salesTarget, weighStats } from "./metrics";
import { fmtInt } from "./format";
import type { ExceptionItem } from "./calc";
import type { Role } from "./types";

export interface Reply { text: string; bullets?: string[]; link?: { href: string; label: string } }
export interface Ctx { role: Role; name: string; owner?: string; dept?: string; from: string; to: string; label: string; exceptions: ExceptionItem[] }

const roleName: Record<Role, string> = { management: "Management", ppc: "Planning (PPC)", purchase: "Purchase", finance: "Finance", sales: "Sales", hr: "HR", depthead: "Department head" };
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9₹%. ]+/g, " ").replace(/\s+/g, " ").trim();
const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));
const pct = (n: number) => `${n.toFixed(1)}%`;
const mt = (n: number) => `${fmtInt(Math.round(n))} MT`;

const denied = (c: Ctx, what: string, path: string, who: string): Reply => ({
  text: `${what} is outside the ${roleName[c.role]} view. ${who} can see it — I only answer from data your login is allowed to open.`,
  link: canOpen(c.role, "/dashboard") ? { href: "/dashboard", label: "Back to my dashboard" } : undefined,
});
const allow = (c: Ctx, ...paths: string[]) => paths.some((p) => canOpen(c.role, p));

/** Suggested questions per role (shown as chips). */
export const suggestions: Record<Role, string[]> = {
  management: ["How is production against plan?", "Which materials need ordering?", "Show open exceptions", "Which employees are below 90%?", "How are sales against target?"],
  ppc: ["How is production against plan?", "Why was there downtime?", "Which materials are below cover?", "Any weighbridge variances?", "How does the plan cascade work?"],
  purchase: ["Which materials need ordering?", "Which POs are delayed?", "Any weighbridge variances?", "How does the audit checker score?", "What is the cover for coal?"],
  finance: ["Any weighbridge variances?", "How does the audit checker score?", "How are sales against target?", "Which POs are delayed?", "What is the average selling rate?"],
  sales: ["How am I doing against target?", "Which customers are overdue to reorder?", "Show my open pipeline", "Which leads need follow-up?", "What is CRR?"],
  hr: ["Which employees are below 90%?", "Who are the top performers?", "How is department performance?", "How are KPI statuses defined?", "Show department scores"],
  depthead: ["How is my team performing?", "Who is at risk in my team?", "How are KPI statuses defined?", "What are my KRAs?", "Who is the top performer?"],
};

interface Intent { id: string; kw: string[]; run: (q: string, c: Ctx) => Reply | null }

const kb = (id: string, kw: string[], text: string, bullets?: string[], link?: Reply["link"]): Intent => ({ id, kw, run: () => ({ text, bullets, link }) });

const intents: Intent[] = [
  kb("hello", ["hello", "hi there", "hey", "good morning", "good evening", "namaste"], "Hello! I can answer questions about your dashboard — production, materials, sales, people performance and how the tool works. Try one of the suggestions below."),
  kb("thanks", ["thank", "thanks", "great", "awesome"], "Glad to help. Ask me anything else about the numbers or how a page works."),
  { id: "who", kw: ["who are you", "what can you do", "help", "what do you do", "how can you help", "capabilit"], run: (_, c) => ({ text: `I'm the SPSIL assistant. You're signed in as ${c.name} (${roleName[c.role]}), so I answer from the data and pages your role can open, for the period selected at the top (${c.label}).`, bullets: ["Live numbers: production, orders, pipeline, stock cover, weighbridge, KPI scores", "Lookups: a customer, lead, employee, material or supplier by name", "How-to: period filter, lead stages, audit scoring, CRR tiers, KPI status bands"] }) },
  kb("period", ["period", "date filter", "date range", "change date", "custom range", "yesterday", "time range", "filter by date"], "The period bar under the top header controls every KPI, chart and table on the page. Pick Yesterday, 7 days, 30 days, month-to-date, last month, quarter-to-date or financial-year-to-date, or choose a custom range. Percent changes compare against the previous period of equal length.", undefined),
  kb("signout", ["sign out", "log out", "logout", "signout"], "Use the Sign out button at the bottom of the left menu (or the account menu at the top right). On mobile, open the menu with the ☰ icon first."),
  kb("price", ["price", "rate today", "discount", "reduce the rate", "quotation price", "negotiat"], faqs[3].a + " Pricing decisions stay with the assigned salesperson and authorised SPSIL staff."),
  kb("access", ["access", "permission", "who can see", "role based", "roles", "rls", "security"], "Each login only sees the modules and records for its role: sales sees its own customers, leads and orders; a department head sees their own team; purchase sees purchase-side audits. In production this is enforced by Supabase Auth and row-level security, with SAP connected read-only."),
  kb("sap", ["sap", "integration", "keka", "data source", "where does the data", "read only"], "SAP is connected read-only (APIs, standard reports or structured extracts) and Keka supplies employee data. This prototype uses sample data that follows the same tables the live feeds will fill.", undefined, canOpen("management", "/platform/data") ? { href: "/platform/data", label: "Data readiness" } : undefined),
  { id: "phases", kw: ["phase", "timeline", "roadmap", "go live", "how long", "weeks", "implementation"], run: () => ({ text: "Delivery runs in five phases:", bullets: phases.map((p) => `${p.name} — ${p.minWeeks === p.maxWeeks ? p.minWeeks : `${p.minWeeks}–${p.maxWeeks}`} weeks`) }) },
  kb("cascade", ["cascade", "plan work", "yield", "norm", "target to plan", "billet requirement", "dri requirement", "required output"], "Production planning works backwards from the monthly TMT sales target: TMT ÷ rolling yield (95.5%) gives billets needed, billets ÷ SMS yield (96%) gives liquid steel, and liquid steel × 0.62 gives the sponge iron (DRI) charge. Change a monthly target on the planning page and every stage, weekly plan and gap alert recalculates.", undefined, { href: "/ppc/planning", label: "Open Sales target → plan" }),
  kb("kpi-status", ["status", "at risk", "on track", "achieved", "band", "kpi status", "defined", "threshold"], "KPI status bands: Achieved ≥ 95%, On Track 90–95%, Review 80–90%, At Risk below 80%. An employee's score is the average of their KPI achievements for the selected months."),
  kb("audit", ["audit", "match score", "critical", "gstin", "mismatch", "weight tolerance", "invoice check", "document check"], "Audit Checker compares the same fields across purchase or sales documents. Verdicts: Match, Partial (format-only differences like date format or Pvt/Ltd), Mismatch, Critical (e.g. GSTIN differences) and Missing. Weights get a 0.3% tolerance and quantities 250 kg. Overall status is MATCH, REVIEW or CRITICAL, and a person always makes the final decision.", undefined, canOpen("management", "/modules/audit-checker") ? { href: "/modules/audit-checker", label: "Open Audit Checker" } : undefined),
  kb("crr", ["crr", "reorder", "tier", "outreach", "buying cycle", "customer retention"], "Customer Reorder (CRR) learns each customer's buying cycle, predicts the next order date and quantity, and drafts outreach for the salesperson. Customers are grouped in tiers A–D by annual volume. Drafts are for the salesperson to review and send — nothing is sent automatically.", undefined, { href: "/modules/crr", label: "Open CRR" }),
  kb("tolerance", ["tolerance", "weighbridge rule", "net weight", "variance rule"], "A weighbridge ticket raises a variance alert when the net weight differs from the expected weight by more than ±0.5%. Alerts stay open until Logistics records the reason."),
  kb("exception-how", ["acknowledge", "exception", "bell"], "The bell at the top shows open exceptions for your role. Each one links to the page where it can be actioned; acknowledged items drop off the count."),
  kb("lead-how", ["new lead", "add lead", "change stage", "move lead", "lead stage", "follow up date", "next action"], "On Leads, click a lead to open its panel: change the stage, add a note or set the next-action date. Use New lead to log an enquiry. The pipeline stages are New → Contacted → Requirement captured → Quoted → Negotiation → Won / Lost."),
  kb("faq-grade", ["grade", "fe 500", "fe 550", "is 1786", "sizes", "diameter"], faqs[0].a + " " + faqs[1].a),

  // ---------------------------------------------------------------- live data
  { id: "exceptions", kw: ["exception", "alert", "issue", "attention", "problem", "urgent", "open items"], run: (_, c) => {
    const list = exceptionsFor(c.role, c.exceptions);
    if (!list.length) return { text: "No open exceptions for your role right now." };
    return { text: `${list.length} open exception${list.length > 1 ? "s" : ""} on your desk:`, bullets: list.slice(0, 6).map((e) => `${e.severity}: ${e.title}`), link: { href: "/dashboard", label: "Open the exception queue" } };
  } },
  { id: "production", kw: ["production", "output", "tmt output", "billet output", "plan vs actual", "against plan", "produced", "manufactur"], run: (_, c) => {
    if (!allow(c, "/ppc/planning", "/dashboard") || c.role === "hr" || c.role === "depthead" || c.role === "purchase" || c.role === "finance" || c.role === "sales") return denied(c, "Plant production data", "/ppc/planning", "Management and the planning desk");
    const p = prodStats(c.from, c.to);
    return { text: `For ${c.label}: TMT ${mt(p.tmt)} (${pct(p.achTmt)} of plan), billets ${mt(p.billet)} (${pct(p.achBillet)}), sponge iron ${mt(p.dri)} (${pct(p.achDri)}). Downtime was ${p.downHours.toFixed(1)} hours over ${p.days} days.`, link: { href: "/ppc/planning", label: "Open plan vs actual" } };
  } },
  { id: "downtime", kw: ["downtime", "stoppage", "breakdown", "shutdown", "stopped"], run: (_, c) => {
    if (!allow(c, "/ppc/capacity") || c.role !== "ppc" && c.role !== "management") return denied(c, "Plant downtime", "/ppc/capacity", "Management and the planning desk");
    const p = prodStats(c.from, c.to);
    return { text: `${p.downHours.toFixed(1)} hours of recorded downtime for ${c.label} (${(p.downHours / Math.max(1, p.days)).toFixed(1)} h/day). The stoppage log on Sales target → plan lists each event by unit and reason.`, link: { href: "/ppc/planning", label: "Open stoppage log" } };
  } },
  { id: "sales", kw: ["sales", "orders booked", "order book", "booked", "against target", "my target", "achievement", "revenue", "how am i doing", "selling rate", "average rate"], run: (q, c) => {
    if (!allow(c, "/sales", "/sales/analytics")) return denied(c, "Sales performance", "/sales/analytics", "Management, Finance and Sales");
    const own = c.role === "sales" ? c.owner : undefined;
    const s = salesStats(c.from, c.to, own);
    if (has(q, "rate", "price") && !has(q, "target")) return { text: `Average realisation for ${c.label}: ₹${fmtInt(Math.round(s.avgRate))} per MT across ${s.orders} orders (${mt(s.mt)}, ${lakh(s.value)}).`, link: { href: "/sales/analytics", label: "Open Sales analytics" } };
    return { text: `${own ? "Your" : "Total"} orders booked in ${c.label}: ${mt(s.mt)} worth ${lakh(s.value)} across ${s.orders} orders from ${s.customers} customers — ${pct(s.ach)} of the ${mt(s.target)} target.`, link: { href: own ? "/sales/analytics" : "/sales/analytics", label: "Open Sales analytics" } };
  } },
  { id: "target", kw: ["monthly target", "sales target", "target for"], run: (_, c) => {
    if (!allow(c, "/sales", "/ppc/planning")) return denied(c, "Sales targets", "/ppc/planning", "Management, Planning and Sales");
    const t = salesTarget(c.from, c.to);
    return { text: `Sales target for ${c.label}: ${mt(t.total)} (TMT ${mt(t.byProduct.tmt)}, billets ${mt(t.byProduct.billet)}, sponge iron ${mt(t.byProduct.dri)}, binding wire ${mt(t.byProduct.wire)}).`, link: { href: "/ppc/planning", label: "Open Sales target → plan" } };
  } },
  { id: "pipeline", kw: ["pipeline", "leads", "lead", "enquir", "follow up", "follow-up", "quoted", "negotiation", "won", "lost"], run: (q, c) => {
    if (!allow(c, "/sales/leads")) return denied(c, "The leads pipeline", "/sales/leads", "Management and Sales");
    const mine = leadsSeed.filter((l) => c.role !== "sales" || l.owner === c.owner);
    const open = mine.filter((l) => l.stage !== "Won" && l.stage !== "Lost");
    const due = open.filter((l) => l.nextAction && l.nextAction <= NOW);
    if (has(q, "follow")) return { text: `${due.length} lead${due.length === 1 ? "" : "s"} have a follow-up due today or overdue.`, bullets: due.slice(0, 5).map((l) => `${l.company} — ${l.stage}, ${lakh(l.value)}`), link: { href: "/sales/leads", label: "Open Leads" } };
    const by = open.reduce<Record<string, number>>((a, l) => ((a[l.stage] = (a[l.stage] ?? 0) + 1), a), {});
    return { text: `${open.length} active leads worth ${lakh(open.reduce((a, l) => a + l.value, 0))}${c.role === "sales" ? " in your pipeline" : " across the team"}.`, bullets: Object.entries(by).map(([k, v]) => `${k}: ${v}`), link: { href: "/sales/leads", label: "Open Leads" } };
  } },
  { id: "overdue", kw: ["overdue", "due to reorder", "reorder due", "dormant", "inactive customer", "not ordered", "customer health", "customers at risk"], run: (_, c) => {
    if (!allow(c, "/sales/customers", "/modules/crr")) return denied(c, "Customer reorder data", "/sales/customers", "Management and Sales");
    const mine = customers.filter((x) => c.role !== "sales" || x.salesperson === c.owner);
    const late = mine.map((x) => ({ x, over: dayDiff(x.lastOrder, NOW) - x.cycleDays })).filter((r) => r.over > 0).sort((a, b) => b.over - a.over);
    return { text: `${late.length} of ${mine.length} customers are past their usual buying cycle. Most overdue:`, bullets: late.slice(0, 5).map((r) => `${r.x.name} — ${r.over} day${r.over === 1 ? "" : "s"} past a ${r.x.cycleDays}-day cycle (${r.x.city})`), link: { href: "/sales/customers", label: "Open Customers" } };
  } },
  { id: "materials", kw: ["material", "stock", "cover", "inventory", "need ordering", "to order", "below safety", "coal", "iron ore", "dolomite", "scrap", "alloy", "refractor", "consumable"], run: (q, c) => {
    if (!allow(c, "/ppc/materials")) return denied(c, "Raw-material stock", "/ppc/materials", "Management, Planning, Purchase and Finance");
    const rows = materials.map((m) => ({ m, cover: (m.stock - m.reserved) / m.dailyReq }));
    const one = rows.find((r) => q.includes(norm(r.m.name).split(" ")[0]));
    if (one) return { text: `${one.m.name}: ${fmtInt(one.m.stock)} ${one.m.unit} in stock (${fmtInt(one.m.reserved)} reserved), ${one.cover.toFixed(1)} days of cover against a ${one.m.leadDays}-day lead time and a safety stock of ${fmtInt(one.m.safety)}. ${one.cover < one.m.leadDays || one.m.stock < one.m.safety ? "This one needs ordering." : "Cover is adequate."}`, link: { href: "/ppc/materials", label: "Open Materials" } };
    const low = rows.filter((r) => r.cover < r.m.leadDays || r.m.stock < r.m.safety);
    return { text: low.length ? `${low.length} of ${rows.length} materials are below lead-time cover or safety stock:` : "All materials are above lead-time cover and safety stock.", bullets: low.map((r) => `${r.m.name} — ${r.cover.toFixed(1)} days cover vs ${r.m.leadDays}-day lead time`), link: { href: "/ppc/materials", label: "Open Materials" } };
  } },
  { id: "po", kw: ["purchase order", "delayed po", "pos delayed", "po ", "supplier", "vendor", "procurement"], run: (_, c) => {
    if (!allow(c, "/ppc/materials")) return denied(c, "Purchase orders", "/ppc/materials", "Management, Planning, Purchase and Finance");
    const late = purchaseOrders.filter((p) => p.status === "Delayed");
    return { text: `${purchaseOrders.length} open purchase orders, ${late.length} delayed.`, bullets: late.map((p) => `${p.id} — ${p.supplier}, ${fmtInt(p.qty)} (expected ${p.expected})`), link: { href: "/ppc/materials", label: "Open PO tracker" } };
  } },
  { id: "weigh", kw: ["weighbridge", "weight variance", "variance", "gate", "vehicle", "truck", "ticket"], run: (_, c) => {
    if (!allow(c, "/ppc/weighbridge")) return denied(c, "Weighbridge data", "/ppc/weighbridge", "Management, Planning, Purchase, Finance");
    const w = weighStats(c.from, c.to, 0.5);
    return { text: `${w.rows.length} vehicles weighed in ${c.label}; ${w.alerts.length} breached the ±0.5% tolerance (${w.varMt.toFixed(1)} MT total variance) and ${w.open.length} are still open. Inbound ${mt(w.netIn)}, outbound ${mt(w.netOut)}.`, link: { href: "/ppc/weighbridge", label: "Open Weighbridge" } };
  } },
  { id: "hr", kw: ["kpi", "employee", "scorecard", "performer", "below 90", "department score", "my team", "team performing", "at risk", "kra", "people", "staff"], run: (q, c) => {
    if (!allow(c, "/hr")) return denied(c, "Employee scorecards", "/hr", "Management and HR");
    const months = monthsIn(c.from, c.to);
    const pool = employees.filter((e) => !c.dept || e.dept === c.dept);
    const sc = pool.map((e) => ({ e, s: empScore(e, months) })).sort((a, b) => b.s - a.s);
    const avg = sc.reduce((a, r) => a + r.s, 0) / (sc.length || 1);
    if (has(q, "top", "best")) return { text: `Top performers for ${c.label}:`, bullets: sc.slice(0, 5).map((r) => `${r.e.name} (${r.e.dept}) — ${pct(r.s)}`), link: { href: "/hr", label: "Open Scorecards" } };
    if (has(q, "below", "risk", "lowest", "weak")) { const low = sc.filter((r) => r.s < 90); return { text: `${low.length} of ${sc.length} employees score below 90% for ${c.label}:`, bullets: low.slice(-6).reverse().map((r) => `${r.e.name} (${r.e.dept}) — ${pct(r.s)}, ${status(r.s)}`), link: { href: "/hr", label: "Open Scorecards" } }; }
    if (has(q, "department")) { const d = [...new Set(pool.map((e) => e.dept))].map((n) => { const m = sc.filter((r) => r.e.dept === n); return `${n} — ${pct(m.reduce((a, r) => a + r.s, 0) / m.length)}`; }); return { text: `Department scores for ${c.label}:`, bullets: d, link: { href: "/hr", label: "Open Scorecards" } }; }
    return { text: `${c.dept ? `${c.dept} team` : "Company"} average KPI score for ${c.label} is ${pct(avg)} across ${sc.length} employees (${sc.filter((r) => r.s < 90).length} below 90%).`, link: { href: "/hr", label: "Open Scorecards" } };
  } },
];

// ------------------------------------------------------------------ entity lookups (by name)
function lookup(q: string, c: Ctx): Reply | null {
  if (allow(c, "/sales/customers")) {
    const cu = customers.find((x) => (c.role !== "sales" || x.salesperson === c.owner) && q.includes(norm(x.name).split(" ").slice(0, 2).join(" ")));
    if (cu) {
      const os = orders.filter((o) => o.customerId === cu.id);
      const last = os[os.length - 1];
      return { text: `${cu.name} (${cu.city}, ${cu.segment}) buys ${cu.product}, about ${fmtInt(cu.monthlyMt)} MT a month on a ${cu.cycleDays}-day cycle with ${cu.creditDays} days credit. Last order ${cu.lastOrder}${last ? ` (${fmtInt(last.qty)} MT of ${last.product})` : ""}. Account owner: ${cu.salesperson}.`, link: { href: "/sales/customers", label: "Open Customers" } };
    }
    const le = leadsSeed.find((l) => (c.role !== "sales" || l.owner === c.owner) && q.includes(norm(l.company).split(" ").slice(0, 2).join(" ")));
    if (le) return { text: `${le.company} (${le.city}) — ${le.stage}, ${fmtInt(le.qty)} MT of ${le.product}, worth ${lakh(le.value)}. Owner ${le.owner}; last activity ${le.lastActivity}${le.nextAction ? `, next action ${le.nextAction}` : ""}.`, link: { href: "/sales/leads", label: "Open Leads" } };
  }
  if (allow(c, "/hr")) {
    const em = employees.find((e) => (!c.dept || e.dept === c.dept) && q.includes(norm(e.name)));
    if (em) { const s = empScore(em, monthsIn(c.from, c.to)); return { text: `${em.name} — ${em.role}, ${em.dept}, reporting to ${em.manager}. Score for ${c.label}: ${pct(s)} (${status(s)}).`, bullets: em.pending.length ? em.pending.map((p) => `Pending: ${p}`) : undefined, link: { href: `/hr?emp=${em.id}`, label: "Open scorecard" } }; }
  }
  if (allow(c, "/ppc/materials")) {
    const su = purchaseOrders.find((p) => q.includes(norm(p.supplier).split(" ")[0]));
    if (su) return { text: `${su.supplier} supplies ${su.materialId}. Open order ${su.id}: ${fmtInt(su.qty)} ordered ${su.orderedOn}, expected ${su.expected} — ${su.status}.`, link: { href: "/ppc/materials", label: "Open Materials" } };
  }
  const sp = salespeople.find((n) => q.includes(norm(n)));
  if (sp && allow(c, "/sales/analytics")) { const s = salesStats(c.from, c.to, sp); return { text: `${sp} booked ${mt(s.mt)} (${lakh(s.value)}) in ${c.label} — ${pct(s.ach)} of their target.`, link: { href: "/sales/analytics", label: "Open Sales analytics" } }; }
  return null;
}

/** Score each intent by keyword hits (longer phrases weigh more) and run the best. */
export function answer(raw: string, c: Ctx): Reply {
  const q = ` ${norm(raw)} `.trim();
  if (!q) return { text: "Type a question and I'll look it up." };
  const found = lookup(q, c);
  let best: { i: Intent; s: number } | null = null;
  for (const i of intents) {
    const s = i.kw.reduce((a, k) => a + (q.includes(k) ? 1 + k.length / 10 : 0), 0);
    if (s > 0 && (!best || s > best.s)) best = { i, s };
  }
  if (found && (!best || best.s < 2.5)) return found;
  if (best) { const r = best.i.run(q, c); if (r) return r; }
  return { text: "I couldn't match that to anything I know yet. I can help with production, materials and POs, weighbridge, sales and leads, customer reorders, KPI scores, and how the tool works.", bullets: suggestions[c.role].slice(0, 3) };
}

/** Role-scoped fact sheet handed to Claude: every live answer this login may see, the knowledge base, and any named record in the question. */
export function factSheet(question: string, c: Ctx): string {
  const out: string[] = [`User: ${c.name}, role ${roleName[c.role]}${c.owner ? `, sales owner ${c.owner}` : ""}${c.dept ? `, department ${c.dept}` : ""}. Selected period: ${c.label} (${c.from} to ${c.to}). Today: ${NOW}.`];
  const render = (r: Reply) => `${r.text}${r.bullets ? "\n" + r.bullets.map((b) => `  - ${b}`).join("\n") : ""}`;
  const live = ["exceptions", "production", "downtime", "sales", "target", "pipeline", "overdue", "materials", "po", "weigh", "hr"];
  for (const i of intents) {
    const probe = i.id === "pipeline" ? "pipeline" : i.id === "overdue" ? "overdue" : i.id === "hr" ? "kpi" : "";
    const r = i.run(probe, c);
    if (!r || r.text.includes("is outside the")) continue;
    out.push(`[${i.id}${live.includes(i.id) ? " – live" : ""}] ${render(r)}`);
  }
  if (c.role === "hr" || c.role === "depthead" || c.role === "management") {
    for (const p of ["top performers", "below 90", "department"]) { const r = intents.find((i) => i.id === "hr")!.run(p, c); if (r) out.push(`[hr – ${p}] ${render(r)}`); }
  }
  const l = lookup(` ${norm(question)} `.trim(), c);
  if (l) out.push(`[record matched in question] ${render(l)}`);
  out.push("[access] Sales logins see only their own customers/leads/orders; department heads only their team; purchase only purchase-side audits; management sees everything.");
  return out.join("\n\n");
}
