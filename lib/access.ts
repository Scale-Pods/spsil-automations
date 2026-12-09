import type { Role } from "./types";

/** Which parts of the tool each login can open. Enforced by the app shell (and by RLS once Supabase is connected). */
const access: Record<Role, string[]> = {
  management: ["/"],
  ppc: ["/dashboard", "/ppc", "/platform/data"],
  purchase: ["/dashboard", "/ppc/materials", "/ppc/weighbridge", "/modules/audit-checker"],
  finance: ["/dashboard", "/ppc/materials", "/ppc/weighbridge", "/modules/audit-checker", "/sales/analytics"],
  sales: ["/dashboard", "/sales", "/modules/crr", "/ppc/planning"],
  hr: ["/dashboard", "/hr"],
  depthead: ["/dashboard", "/hr"],
};

export function canOpen(role: Role, path: string) {
  return access[role].some((p) => p === "/" || path === p || path.startsWith(p + "/"));
}

export const roleHome: Record<Role, string> = {
  management: "Management overview", ppc: "Plant & planning desk", purchase: "Procurement desk", finance: "Audit & finance desk",
  sales: "My sales desk", hr: "People performance", depthead: "Department scorecard",
};

/** Exceptions each role needs to see on its own desk. */
const exceptionTypes: Record<Role, string[] | "all"> = {
  management: "all",
  ppc: ["Production gap", "Capacity constraint", "Weighbridge variance"],
  purchase: ["Material shortfall", "Delayed PO", "Approval pending"],
  finance: ["Weighbridge variance", "Delayed PO"],
  sales: [], hr: [], depthead: [],
};
export const exceptionsFor = <T extends { type: string }>(role: Role, all: T[]) => {
  const t = exceptionTypes[role];
  return t === "all" ? all : all.filter((e) => t.includes(e.type));
};
