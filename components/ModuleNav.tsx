"use client";
import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function ModuleNav({ items }: { items: { href: string; label: string; count?: number }[] }) {
  const path = usePathname();
  const active = (href: string, i: number) => (i === 0 ? path === href : path === href || path.startsWith(href + "/"));
  return (
    <nav aria-label="Module sections" className="-mt-1 mb-5 flex gap-1 overflow-x-auto border-b border-[var(--line)] whitespace-nowrap">
      {items.map((it, i) => (
        <Link key={it.href} href={it.href} aria-current={active(it.href, i) ? "page" : undefined}
          className={clsx("-mb-px border-b-2 px-3 py-2 text-[13px] font-medium", active(it.href, i) ? "border-[var(--amber)] text-[var(--ink)]" : "border-transparent text-[var(--ink-3)] hover:text-[var(--ink)]")}>
          {it.label}
          {it.count != null && <span className="num ml-1.5 rounded-[3px] bg-[#eef0f3] px-1 text-[11px] text-[var(--ink-2)]">{it.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
