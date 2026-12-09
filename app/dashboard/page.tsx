"use client";
import { FinanceHome, HrHome, ManagementHome, PpcHome, PurchaseHome, SalesHome } from "@/components/dash/roles";
import { useStore } from "@/lib/store";

export default function Dashboard() {
  const { role } = useStore();
  switch (role) {
    case "ppc": return <PpcHome />;
    case "purchase": return <PurchaseHome />;
    case "finance": return <FinanceHome />;
    case "sales": return <SalesHome />;
    case "hr":
    case "depthead": return <HrHome />;
    default: return <ManagementHome />;
  }
}
