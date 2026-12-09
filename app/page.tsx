import { ArrowRight, Ban, Eye, FileLock2, UserCheck } from "lucide-react";
import Image from "next/image";
import { AuthCta, LandingHeader, Preview } from "@/components/landing";

const opportunities = [
  "Production plans need to reflect monthly sales commitments",
  "Raw-material requirements need to be calculated from planned output",
  "Production gaps against planned output should be visible",
  "Furnace, boiler and power requirements need better planning",
  "Procurement teams need advance alerts instead of spreadsheets and follow-ups",
  "Management needs clear visibility into production and procurement performance",
  "Employee performance should be measured through actual business output",
];
const states: [string, string][] = [
  ["Data distributed across SAP reports and operational records", "Centralised data layer"],
  ["Manual planning through Excel", "Automated production calculations"],
  ["Department-wise coordination", "Production planning and exception alerts"],
  ["Separate follow-ups for procurement and production", "Procurement recommendations"],
  ["Limited employee-to-transaction attribution", "Role-based dashboards and scorecards from operational data"],
];
const ppc = ["Convert monthly sales targets into production plans", "Calculate daily and weekly material requirements", "Monitor production against planned targets", "Recommend furnace, boiler and capacity-utilisation scenarios", "Generate procurement alerts", "Track production gaps and operational exceptions"];
const hr = ["KRA and KPI configuration", "Employee-wise performance tracking", "Department-level scorecards", "Automated extraction of actual performance from SAP", "Employee-to-transaction responsibility mapping", "Management performance dashboards"];
const flow = [["TMT demand", "Monthly sales targets"], ["Rolling mill", "Mill production needs"], ["Billets", "Billet volumes"], ["Steel melting", "Furnace requirement"], ["Sponge iron / DRI", "DRI quantities"]];
const phases: [string, string, string][] = [
  ["Phase 1", "Discovery & blueprint", "2 weeks"], ["Phase 2", "SAP data foundation", "2–3 weeks"], ["Phase 3", "PPC engine", "4–5 weeks"], ["Phase 4", "HR performance management", "3–4 weeks"], ["Phase 5", "UAT & go-live", "2–3 weeks"],
];
const trust = [
  { i: Eye, t: "Read-only first", d: "SAP integration is read-only to begin with, with no unnecessary modification of the SAP core." },
  { i: UserCheck, t: "People approve", d: "Authorised purchase staff approve buying and vendors. Management owns performance decisions. Salespeople set every price." },
  { i: Ban, t: "No plant control", d: "No PLC/SCADA control. The platform recommends scenarios; it never starts, stops or controls machinery." },
  { i: FileLock2, t: "Confidentiality built in", d: "Mutual NDA before data exchange, encryption at rest and in transit, least-privilege access and audit history." },
];

const Eyebrow = ({ children, light }: { children: string; light?: boolean }) => (
  <div className={`mb-3 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] ${light ? "text-[var(--amber)]" : "text-[var(--brand)]"}`}><span className="h-[3px] w-6 bg-[var(--amber)]" />{children}</div>
);

export default function Landing() {
  return (
    <div className="bg-white text-[var(--ink)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <LandingHeader />
      <main id="main">
        {/* Hero */}
        <section className="border-b border-[var(--line)] bg-[var(--bg)]">
          <div className="mx-auto grid max-w-[1180px] items-center gap-10 px-5 py-14 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
            <div>
              <Eyebrow>Operational Control Tower · Prepared for SPSIL</Eyebrow>
              <h1 className="text-[36px] font-semibold leading-[1.08] tracking-[-0.025em] sm:text-[48px]">Connect sales targets to production, procurement and people.</h1>
              <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[var(--ink-2)]">A connected planning and performance system for Shreeyam Power &amp; Steel Industries, replacing manually maintained Excel sheets and individual coordination with one source of truth built on SAP data.</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <AuthCta size="lg" />
                <a href="#preview" className="btn !h-11 !px-5 !text-[14.5px]">See the dashboard</a>
              </div>
              <dl className="mt-10 grid max-w-xl grid-cols-2 gap-x-8 gap-y-4 border-t border-[var(--line)] pt-6 text-[13px]">
                <div><dt className="text-[var(--ink-3)]">Integrated steel manufacturer</dt><dd className="mt-0.5 font-semibold">Sponge iron · Billets · TMT bars · Binding wire</dd></div>
                <div><dt className="text-[var(--ink-3)]">Supported by</dt><dd className="mt-0.5 font-semibold">60 MW captive power plant</dd></div>
              </dl>
            </div>
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden rounded-[8px] border border-[var(--line)] bg-[var(--navy)] lg:max-w-none">
              <Image src="/hero-furnace.jpg" alt="Hot steel emerging from a rolling stand inside a steel plant" fill priority sizes="(min-width:1024px) 40vw, 90vw" className="object-cover" />
              <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(0deg,rgba(10,37,64,.92),rgba(10,37,64,0))] p-5 pt-16 text-white">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--amber)]">One operational environment</div>
                <p className="mt-1 text-[14px] text-white/85">Two connected modules sharing one data and integration layer.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Problem */}
        <section id="problem" className="scroll-mt-20">
          <div className="mx-auto max-w-[1180px] px-5 py-16 lg:py-20">
            <Eyebrow>Why this</Eyebrow>
            <h2 className="max-w-3xl text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[36px]">The requirement is production intelligence, not just operational reporting.</h2>
            <div className="mt-10 grid gap-10 lg:grid-cols-2">
              <ol className="space-y-3.5">
                {opportunities.map((t, i) => (
                  <li key={t} className="flex gap-4 border-b border-[var(--line-soft)] pb-3.5 text-[15px] text-[var(--ink-2)] last:border-0"><span className="num w-6 shrink-0 pt-0.5 text-[var(--brand)]">{String(i + 1).padStart(2, "0")}</span>{t}</li>
                ))}
              </ol>
              <div className="self-start overflow-hidden rounded-[6px] border border-[var(--line)]">
                <div className="grid grid-cols-2 bg-[var(--brand)] text-[12px] font-semibold uppercase tracking-wide text-white"><div className="px-4 py-3">Today</div><div className="px-4 py-3">With the platform</div></div>
                {states.map(([a, b]) => (
                  <div key={a} className="grid grid-cols-2 border-t border-[var(--line-soft)] text-[13.5px]"><div className="px-4 py-3 text-[var(--ink-2)]">{a}</div><div className="px-4 py-3 font-medium">{b}</div></div>
                ))}
              </div>
            </div>
            <p className="mt-6 text-[13.5px] text-[var(--ink-3)]">It complements SAP and existing systems. It is not an ERP replacement or a plant-control system.</p>
          </div>
        </section>

        {/* Modules */}
        <section id="modules" className="scroll-mt-20 border-y border-[var(--line)] bg-[var(--bg)]">
          <div className="mx-auto max-w-[1180px] px-5 py-16 lg:py-20">
            <Eyebrow>Two primary solutions</Eyebrow>
            <h2 className="max-w-3xl text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[36px]">One for the plant. One for the people running it.</h2>
            <div className="mt-10 grid gap-5 lg:grid-cols-2">
              {[{ n: "1", t: "PPC Operational Control Tower", d: "From sales commitment to shop floor, with raw-material cover and equipment capacity in the same picture.", items: ppc }, { n: "2", t: "HR Performance Management", d: "Measure employees through actual business contribution, using the transactions they are responsible for.", items: hr }].map((m) => (
                <article key={m.n} className="rounded-[8px] bg-[#1f3864] p-7 text-white">
                  <div className="num text-[12px] text-white/55">Module {m.n}</div>
                  <h3 className="mt-1 text-[22px] font-semibold tracking-[-0.01em]">{m.t}</h3>
                  <p className="mt-2 text-[14.5px] text-white/75">{m.d}</p>
                  <ul className="mt-5 space-y-2 text-[14px] text-white/90">{m.items.map((t) => <li key={t} className="flex gap-2.5"><span className="mt-[9px] h-[5px] w-[5px] shrink-0 bg-[var(--amber)]" />{t}</li>)}</ul>
                </article>
              ))}
            </div>
            <p className="mt-6 text-[14px] text-[var(--ink-2)]">Modules can be implemented independently or progressively. Future modules on the same layer: <strong>Audit Checker</strong> (document verification and discrepancy identification) and <strong>Customer Reorder &amp; Retention</strong>.</p>
          </div>
        </section>

        {/* Preview */}
        <section id="preview" className="scroll-mt-20 bg-[var(--navy)] text-white">
          <div className="mx-auto max-w-[1180px] px-5 py-16 lg:py-20">
            <Eyebrow light>The dashboard</Eyebrow>
            <h2 className="max-w-3xl text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[36px]">Built around the decisions your teams make every day.</h2>
            <div className="mt-8"><Preview /></div>
          </div>
        </section>

        {/* Flow */}
        <section id="flow" className="scroll-mt-20">
          <div className="mx-auto max-w-[1180px] px-5 py-16 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
              <div>
                <Eyebrow>How it plans</Eyebrow>
                <h2 className="text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[36px]">Monthly target in. Stage-by-stage requirement out.</h2>
                <p className="mt-4 text-[15px] text-[var(--ink-2)]">The system uses SPSIL&apos;s production norms, yield ratios, consumption factors and approved process constraints to calculate what each stage must deliver, then compares plan against actual every day.</p>
                <p className="mt-3 text-[13.5px] text-[var(--ink-3)]">No ratios or yield figures are assumed by ScalePods. Plans are decision support, reviewed by SPSIL&apos;s operations team.</p>
              </div>
              <div>
                <ol className="grid gap-2 sm:grid-cols-5">
                  {flow.map(([t, d], i) => (
                    <li key={t} className="relative rounded-[6px] border border-[var(--line)] bg-[var(--brand-wash)] p-3.5">
                      <div className="num text-[11px] text-[var(--ink-3)]">{String(i + 1).padStart(2, "0")}</div>
                      <div className="mt-0.5 text-[14px] font-semibold text-[var(--brand-ink)]">{t}</div>
                      <div className="mt-0.5 text-[12px] text-[var(--ink-2)]">{d}</div>
                      {i < flow.length - 1 && <ArrowRight size={14} className="absolute -right-[11px] top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white text-[var(--ink-3)] sm:block" aria-hidden />}
                    </li>
                  ))}
                </ol>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {[["Gap alerts", "Target not achieved, billet requirement above capacity, insufficient DRI, materials not covered."], ["Procurement intelligence", "What to buy, how much, and when — from stock, consumption, open POs, lead times and safety stock."], ["Capacity scenarios", "Required heats against furnace capacity and utility headroom, with alternatives for the team to evaluate."], ["Weighbridge visibility", "Barcode-linked dispatch records compared to weights; variances held until a person clears them."]].map(([t, d]) => (
                    <li key={t} className="border-t-2 border-[var(--brand)] pt-2.5"><div className="text-[14px] font-semibold">{t}</div><p className="mt-0.5 text-[13px] text-[var(--ink-2)]">{d}</p></li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Trust */}
        <section id="trust" className="scroll-mt-20 border-y border-[var(--line)] bg-[var(--bg)]">
          <div className="mx-auto max-w-[1180px] px-5 py-16 lg:py-20">
            <Eyebrow>Control &amp; security</Eyebrow>
            <h2 className="max-w-3xl text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[36px]">It recommends. Your people decide.</h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {trust.map(({ i: Icon, t, d }) => (
                <div key={t} className="rounded-[6px] border border-[var(--line)] bg-white p-5"><Icon size={20} strokeWidth={1.7} className="text-[var(--brand)]" /><h3 className="mt-3 text-[15px] font-semibold">{t}</h3><p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-2)]">{d}</p></div>
              ))}
            </div>
            <p className="mt-6 text-[13.5px] text-[var(--ink-2)]">Works with SAP, Keka, weighbridge and barcode systems, and approved email and messaging, through a common data layer. Hosting in an SPSIL-controlled Azure or AWS environment, or another client-approved cloud.</p>
          </div>
        </section>

        {/* Roadmap */}
        <section id="roadmap" className="scroll-mt-20">
          <div className="mx-auto max-w-[1180px] px-5 py-16 lg:py-20">
            <Eyebrow>Roadmap</Eyebrow>
            <h2 className="max-w-3xl text-[30px] font-semibold leading-tight tracking-[-0.02em] sm:text-[36px]">A phased programme of about 12–16 weeks.</h2>
            <ol className="mt-10 grid gap-3 md:grid-cols-5">
              {phases.map(([p, t, w], i) => (
                <li key={p} className="rounded-[6px] border border-[var(--line)] p-4">
                  <div className="num text-[11.5px] text-[var(--ink-3)]">{p}</div>
                  <div className="mt-1 text-[14.5px] font-semibold leading-snug">{t}</div>
                  <div className="num mt-2 text-[12.5px] text-[var(--brand)]">{w}</div>
                  <div className="mt-3 h-1 bg-[#e8ebef]"><div className="h-full bg-[var(--brand)]" style={{ width: `${[20, 30, 45, 60, 85][i]}%` }} /></div>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-[14px] text-[var(--ink-2)]">Followed by 21 days of post-go-live hypercare. Baselines are set before deployment and progress is reviewed at 30, 60 and 90 days. No predetermined savings or improvements are promised.</p>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-[var(--brand)] text-white">
          <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-6 px-5 py-14">
            <div>
              <h2 className="max-w-xl text-[28px] font-semibold leading-tight tracking-[-0.02em]">Walk through the platform with sample data.</h2>
              <p className="mt-2 text-[15px] text-white/80">Sign in with a demo role and try approvals, scenarios and scorecards.</p>
            </div>
            <AuthCta size="lg" className="!border-white !bg-white !text-[var(--brand-ink)] hover:!bg-[var(--amber)] hover:!border-[var(--amber)]" />
          </div>
        </section>
      </main>
    </div>
  );
}
