"use client";
import { Portal, usePopover } from "./fields";
import clsx from "clsx";
import {
  Activity, BarChart3, BellRing, Boxes, CalendarRange, ClipboardCheck, Contact, Factory, FileSearch, Gauge, Handshake, IndianRupee,
  Home, LayoutDashboard, Link2, LogOut, Menu, Network, Scale, ScrollText, Target, UserPlus, Users, Zap, X, Database,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { fmtDateLong, TODAY } from "@/lib/format";
import { canOpen, exceptionsFor, roleHome } from "@/lib/access";
import { PeriodProvider } from "@/lib/period";
import { StoreProvider, useStore } from "@/lib/store";
import { PeriodBar } from "./PeriodBar";
import { Assistant } from "./Assistant";
import { AuditProvider } from "./audit/AuditContext";
import { CrrProvider } from "./crr/CrrContext";
import { LeadsProvider } from "./sales/LeadsContext";

const nav: { group: string; items: { href: string; label: string; icon: typeof Gauge; badge?: "exceptions" }[] }[] = [
  { group: "Overview", items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, badge: "exceptions" }] },
  {
    group: "Plant & planning",
    items: [
      { href: "/ppc/planning", label: "Sales target → plan", icon: Target },
      { href: "/ppc/materials", label: "Materials & procurement", icon: Boxes },
      { href: "/ppc/capacity", label: "Capacity & utilities", icon: Zap },
      { href: "/ppc/weighbridge", label: "Weighbridge", icon: Scale },
    ],
  },
  {
    group: "Sales",
    items: [
      { href: "/sales/leads", label: "Leads", icon: UserPlus },
      { href: "/sales/customers", label: "Customers", icon: Contact },
      { href: "/sales/analytics", label: "Sales analytics", icon: BarChart3 },
      { href: "/modules/crr", label: "Customer reorder (CRR)", icon: Handshake },
    ],
  },
  {
    group: "People performance",
    items: [
      { href: "/hr", label: "Scorecards", icon: Users },
      { href: "/hr/kra-kpi", label: "KRA & KPI setup", icon: ClipboardCheck },
      { href: "/hr/mapping", label: "Responsibility mapping", icon: Network },
    ],
  },
  { group: "Controls", items: [{ href: "/modules/audit-checker", label: "Audit Checker", icon: FileSearch }] },
  {
    group: "Platform",
    items: [
      { href: "/platform/integrations", label: "Integrations & security", icon: Link2 },
      { href: "/platform/data", label: "Data readiness", icon: Database },
      { href: "/platform/roadmap", label: "Roadmap & next steps", icon: CalendarRange },
    ],
  },
  {
    group: "Project",
    items: [
      { href: "/proposal", label: "Proposal overview", icon: ScrollText },
      { href: "/commercials", label: "Commercials", icon: IndianRupee },
    ],
  },
];

/** Pages that are driven by the global period selector. */
const periodPaths = ["/dashboard", "/ppc/planning", "/ppc/materials", "/ppc/capacity", "/ppc/weighbridge", "/sales", "/modules/audit-checker"];
const usesPeriod = (path: string) => path === "/hr" || periodPaths.some((p) => path === p || path.startsWith(p + "/"));

function Brand() {
  return (
    <Link href="/dashboard" className="block px-5 pb-4 pt-5" aria-label="Shreeyam Power & Steel Industries – home">
      <Image src="/shreeyam-logo.png" alt="Shreeyam" width={325} height={62} priority className="h-auto w-[148px]" />
      <div className="mt-2 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--ink-3)]">Power &amp; Steel Industries Ltd.</div>
    </Link>
  );
}

export function PoweredBy({ compact }: { compact?: boolean }) {
  return (
    <div className={clsx("bg-[var(--navy)] text-white", compact ? "px-5 py-4" : "px-5 py-5")}>
      <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/55">Powered by</div>
      <a href="https://www.scalepods.co" target="_blank" rel="noreferrer" className="mt-1.5 block">
        <Image src="/scalepods-logo-white.png" alt="ScalePods" width={458} height={76} className="h-auto w-[120px]" />
      </a>
      {!compact && <p className="mt-2 text-[11.5px] leading-snug text-white/60">Building intelligent workflows. Enabling operational excellence.</p>}
    </div>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const { exceptions, role } = useStore();
  const { signOut } = useAuth();
  const router = useRouter();
  const shown = nav.map((g) => ({ ...g, items: g.items.filter((i) => canOpen(role, i.href)) })).filter((g) => g.items.length);
  const open = exceptionsFor(role, exceptions).length;
  return (
    <div className="flex h-full flex-col">
      <Brand />
      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Primary">
        {shown.map((g) => (
          <div key={g.group} className="mb-4">
            <div className="px-2 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-3)]">{g.group}</div>
            {g.items.map((it) => {
              const active = path === it.href || path.startsWith(it.href + "/");
              const Icon = it.icon;
              return (
                <Link key={it.href} href={it.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                  className={clsx("relative flex items-center gap-2.5 rounded-[4px] px-2 py-[7px] text-[13px]",
                    active ? "bg-[var(--brand-tint)] font-semibold text-[var(--brand-ink)]" : "text-[var(--ink-2)] hover:bg-[#f0f2f5]")}>
                  {active && <span className="absolute inset-y-1 left-0 w-[3px] rounded-r bg-[var(--amber)]" />}
                  <Icon size={16} strokeWidth={1.8} className={active ? "text-[var(--brand)]" : "text-[var(--ink-3)]"} />
                  <span className="flex-1">{it.href === "/dashboard" ? roleHome[role] : it.label}</span>
                  {it.badge === "exceptions" && open > 0 && (
                    <span className="num rounded-[3px] bg-[var(--bad)] px-1.5 text-[11px] font-semibold text-white">{open}</span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="border-t border-[var(--line)] p-3">
        <button onClick={() => { signOut(); router.replace("/login"); }} className="flex w-full items-center gap-2.5 rounded-[4px] px-2 py-2 text-[13px] font-medium text-[var(--bad)] hover:bg-[var(--bad-tint)]"><LogOut size={16} strokeWidth={1.8} /> Sign out</button>
      </div>
      <PoweredBy compact />
    </div>
  );
}

function UserMenu() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { popRef, style, ready, place } = usePopover(btn, open, close, { minWidth: 248, height: 190, align: "right" });
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && (setOpen(false), btn.current?.focus());
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  if (!user) return null;
  const initials = user.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  return (
    <>
      <button ref={btn} onClick={() => { place(); setOpen((o) => !o); }} aria-haspopup="menu" aria-expanded={open} aria-label={`Account menu for ${user.name}`}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--brand)] text-[11px] font-semibold text-white hover:bg-[var(--brand-ink)]">{initials}</button>
      {open && (
        <Portal>
          <div ref={popRef} role="menu" style={style} className={clsx("rise w-[248px] rounded-[6px] border border-[var(--line)] bg-white py-1 shadow-[0_8px_28px_rgba(10,37,64,.16)]", !ready && "invisible")}>
            <div className="border-b border-[var(--line-soft)] px-3 py-2.5">
              <div className="text-[13px] font-semibold">{user.name}</div>
              <div className="text-[12px] text-[var(--ink-2)]">{user.title}</div>
              <div className="num mt-0.5 truncate text-[11.5px] text-[var(--ink-3)]">{user.email}</div>
            </div>
            <Link role="menuitem" href="/" className="flex items-center gap-2 px-3 py-2 text-[13px] hover:bg-[var(--brand-wash)]" onClick={() => setOpen(false)}><Home size={14} className="text-[var(--ink-3)]" /> Project home page</Link>
            <button role="menuitem" className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[var(--bad)] hover:bg-[var(--bad-tint)]" onClick={() => { setOpen(false); signOut(); router.replace("/login"); }}><LogOut size={14} /> Sign out</button>
          </div>
        </Portal>
      )}
    </>
  );
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const { role, exceptions } = useStore();
  const { user } = useAuth();
  const open = exceptionsFor(role, exceptions).length;
  return (
    <header className="topbar sticky top-0 z-30 flex h-[52px] items-center gap-2 border-b border-[var(--line)] bg-white/95 px-3 backdrop-blur sm:gap-3 sm:px-4 lg:px-6">
      <button className="rounded p-1.5 text-[var(--ink-2)] hover:bg-[#eef0f3] lg:hidden" onClick={onMenu} aria-label="Open navigation"><Menu size={18} /></button>
      <Link href="/dashboard" className="lg:hidden" aria-label="Shreeyam – home"><Image src="/shreeyam-logo.png" alt="Shreeyam" width={325} height={62} className="h-auto w-[84px]" /></Link>
      <div className="hidden items-center gap-2 text-[12.5px] text-[var(--ink-2)] sm:flex">
        <Factory size={14} className="text-[var(--ink-3)]" />
        <span className="font-medium text-[var(--ink)]">Integrated steel plant · Gandhidham, Kutch</span>
        <span className="text-[var(--line)]">|</span>
        <span>FY 2026-27</span>
      </div>
      <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
        <span className="hidden text-[12px] text-[var(--ink-3)] lg:inline">
          <Activity size={12} className="mr-1 inline" />
          Data as of <span className="num text-[var(--ink-2)]">{fmtDateLong(TODAY)}, 06:00</span>
        </span>
        <span className="hidden rounded-[3px] border border-dashed border-[#d3a72f] bg-[var(--amber-tint)] px-1.5 py-[1px] text-[10.5px] font-semibold uppercase tracking-wide text-[var(--amber-ink)] sm:inline" title="Demo environment: figures are illustrative">Demo data</span>
        <Link href="/dashboard" className="relative rounded p-1.5 text-[var(--ink-2)] hover:bg-[#eef0f3]" aria-label={`${open} open exceptions`}>
          <BellRing size={17} />
          {open > 0 && <span className="num absolute -right-0.5 -top-0.5 min-w-[16px] rounded-full bg-[var(--bad)] px-1 text-center text-[10px] font-semibold leading-4 text-white">{open}</span>}
        </Link>
        <span className="hidden max-w-[210px] truncate rounded-[4px] bg-[var(--brand-tint)] px-2 py-1 text-[12px] font-semibold text-[var(--brand-ink)] md:inline" title={user?.title}>{user?.name}</span>
        <UserMenu />
      </div>
    </header>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-[var(--line)] bg-white lg:block">
        <SideNav />
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-[#0a2540]/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[268px] bg-white shadow-xl">
            <button className="absolute right-2 top-2 rounded p-1.5 hover:bg-[#eef0f3]" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={16} /></button>
            <SideNav onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <Topbar onMenu={() => setOpen(true)} />
        <main className="flex-1 px-4 pb-6 pt-0 lg:px-8">
          {usesPeriod(path) ? <PeriodBar /> : <div className="h-6" />}
          <div className="mx-auto max-w-[1240px]">{children}</div>
        </main>
        <Assistant />
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return (
    <StoreProvider key={user?.email} initialRole={user?.role ?? "management"}>
      <PeriodProvider>
        <AuditProvider><CrrProvider><LeadsProvider><Frame>{children}</Frame></LeadsProvider></CrrProvider></AuditProvider>
      </PeriodProvider>
    </StoreProvider>
  );
}
