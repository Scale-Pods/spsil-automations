"use client";
import type { ReactNode } from "react";
import { ModuleNav } from "@/components/ModuleNav";
import { PageHeader } from "@/components/ui";

export default function Layout({ children }: { children: ReactNode }) {
  return (
      <div className="rise">
        <PageHeader eyebrow="Sales" title="Customer Reorder & Retention (CRR)"
          lede="Predict when each existing customer will reorder, follow up automatically on the right channel, capture the requirement and hand the quotation to the salesperson." />
        <ModuleNav items={[
          { href: "/modules/crr", label: "Overview" },
          { href: "/modules/crr/predictions", label: "Predictions" },
          { href: "/modules/crr/outreach", label: "Outreach" },
          { href: "/modules/crr/requirements", label: "Requirements & quotes" },
        ]} />
        {children}
      </div>
  );
}
