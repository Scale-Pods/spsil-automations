"use client";
import clsx from "clsx";
import { ArrowRight, Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";

const links = [
  ["#problem", "Why this"],
  ["#modules", "Modules"],
  ["#preview", "The dashboard"],
  ["#flow", "How it plans"],
  ["#trust", "Control & security"],
  ["#roadmap", "Roadmap"],
];

export function AuthCta({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  const { user, ready } = useAuth();
  const cls = clsx("btn btn-primary", size === "lg" && "!h-11 !px-5 !text-[14.5px]", className);
  if (ready && user) return <Link href="/dashboard" className={cls}>Open dashboard <ArrowRight size={size === "lg" ? 17 : 15} /></Link>;
  return <Link href="/login" className={cls}>Sign in <ArrowRight size={size === "lg" ? 17 : 15} /></Link>;
}

export function LandingHeader() {
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const f = () => setStuck(window.scrollY > 8);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <header className={clsx("sticky top-0 z-40 border-b bg-white/95 backdrop-blur transition-colors", stuck ? "border-[var(--line)]" : "border-transparent")}>
      <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-6 px-5">
        <Link href="/" aria-label="Shreeyam Power & Steel Industries – home"><Image src="/shreeyam-logo.png" alt="Shreeyam" width={325} height={62} priority className="h-auto w-[128px]" /></Link>
        <nav className="ml-4 hidden items-center gap-5 lg:flex" aria-label="Page sections">
          {links.map(([h, l]) => <a key={h} href={h} className="text-[13.5px] font-medium text-[var(--ink-2)] hover:text-[var(--brand)]">{l}</a>)}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <AuthCta />
          <button className="rounded p-2 text-[var(--ink-2)] hover:bg-[#eef0f3] lg:hidden" onClick={() => setOpen((o) => !o)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>{open ? <X size={18} /> : <Menu size={18} />}</button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-[var(--line)] bg-white px-5 py-2 lg:hidden" aria-label="Page sections">
          {links.map(([h, l]) => <a key={h} href={h} onClick={() => setOpen(false)} className="block border-b border-[var(--line-soft)] py-3 text-[14px] font-medium text-[var(--ink-2)] last:border-0">{l}</a>)}
        </nav>
      )}
    </header>
  );
}

const shots = [
  { id: "overview", label: "Control tower", src: "/preview-overview.jpg", alt: "Operations overview dashboard showing production, raw materials, equipment and procurement panels with an exception queue", note: "Production, raw-material cover, equipment loading and procurement in one view, with an alert queue ranked by severity." },
  { id: "planning", label: "Target to plan", src: "/preview-planning.jpg", alt: "Sales target to production planning page with the cascade from TMT demand to DRI requirement", note: "Change a monthly sales target and every stage requirement, weekly plan and gap alert recalculates." },
  { id: "materials", label: "Procurement", src: "/preview-materials.jpg", alt: "Raw-material coverage dashboard with alerts and a recommendation approval flow", note: "Cover against lead time, delayed POs, and recommendations that wait for an authorised approver." },
  { id: "hr", label: "Scorecards", src: "/preview-hr.jpg", alt: "HR performance dashboard with department performance and employee scorecards", note: "Employee-level KRA/KPI achievement computed from the transactions people are actually responsible for." },
];

export function Preview() {
  const [i, setI] = useState(0);
  const s = shots[i];
  return (
    <div>
      <div role="tablist" aria-label="Dashboard previews" className="flex gap-1 overflow-x-auto border-b border-white/15 whitespace-nowrap">
        {shots.map((t, k) => (
          <button key={t.id} role="tab" aria-selected={i === k} onClick={() => setI(k)}
            className={clsx("-mb-px border-b-2 px-4 py-2.5 text-[13.5px] font-medium", i === k ? "border-[var(--amber)] text-white" : "border-transparent text-white/60 hover:text-white")}>{t.label}</button>
        ))}
      </div>
      <div className="mt-5 overflow-hidden rounded-[8px] border border-white/15 bg-white shadow-[0_24px_60px_rgba(0,0,0,.35)]">
        <Image key={s.src} src={s.src} alt={s.alt} width={1440} height={900} sizes="(min-width:1180px) 1136px, 100vw" className="h-auto w-full" />
      </div>
      <p className="mt-4 max-w-2xl text-[14px] text-white/75">{s.note} <span className="text-white/45">Sample data shown.</span></p>
    </div>
  );
}
