"use client";
import type { ReactNode } from "react";
import { useAudits } from "@/components/audit/AuditContext";
import { ModuleNav } from "@/components/ModuleNav";
import { PageHeader } from "@/components/ui";

function Nav() {
  const { records } = useAudits();
  const open = records.filter((r) => !r.decision).length;
  return (
    <>
      <PageHeader eyebrow="Controls" title="Audit Checker"
        lede="Upload purchase and sales documents; the system lines them up side by side, compares every field and flags what needs a human decision." />
      <ModuleNav items={[
        { href: "/modules/audit-checker", label: "Dashboard" },
        { href: "/modules/audit-checker/purchase", label: "Purchase audit" },
        { href: "/modules/audit-checker/sales", label: "Sales audit" },
        { href: "/modules/audit-checker/history", label: "History", count: open },
        { href: "/modules/audit-checker/analytics", label: "Analytics" },
      ]} />
    </>
  );
}
export default function Layout({ children }: { children: ReactNode }) {
  return <div className="rise"><Nav />{children}</div>;
}
