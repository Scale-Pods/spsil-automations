"use client";
import { ArrowLeft, Check, CircleAlert, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { DEMO_PASSWORD, demoAccounts, safeNext, useAuth } from "@/lib/auth";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { user, ready, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    if (ready && user && !busy) router.replace(next);
  }, [ready, user, busy, next, router]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your work email and password.");
      return;
    }
    setBusy(true);
    const r = await signIn(email, password, remember);
    if (r.ok) router.replace(next);
    else {
      setError(r.error);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[400px]">
      <Link href="/" className="mb-8 inline-flex items-center gap-1.5 text-[12.5px] text-[var(--ink-3)] hover:text-[var(--ink)]"><ArrowLeft size={14} /> Back to project home</Link>
      <Image src="/shreeyam-logo.png" alt="Shreeyam Power & Steel Industries" width={325} height={62} priority className="h-auto w-[150px]" />
      <h1 className="mt-8 text-[26px] font-semibold tracking-[-0.02em]">Sign in</h1>
      <p className="mt-1.5 text-[14px] text-[var(--ink-2)]">Access the Operational Control Tower and HR Performance dashboards.</p>

      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        {error && (
          <div role="alert" className="flex gap-2 rounded-[4px] border border-[#e6b3ae] bg-[var(--bad-tint)] px-3 py-2.5 text-[13px] text-[#7d1a14]"><CircleAlert size={16} className="mt-[1px] shrink-0" />{error}</div>
        )}
        <label className="block text-[12.5px] font-medium text-[var(--ink-2)]">
          Work email
          <input type="email" autoComplete="username" inputMode="email" className="field mt-1 !h-10 w-full !text-[14px]" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" autoFocus />
        </label>
        <label className="block text-[12.5px] font-medium text-[var(--ink-2)]">
          <span className="flex items-center justify-between">Password
            <button type="button" className="text-[12px] font-medium text-[var(--brand)] hover:underline" onClick={() => setForgot((f) => !f)}>Forgot password?</button></span>
          <span className="relative mt-1 block">
            <input type={show ? "text" : "password"} autoComplete="current-password" className="field !h-10 w-full !pr-10 !text-[14px]" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-2 text-[var(--ink-3)] hover:text-[var(--ink)]">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </span>
        </label>
        {forgot && <p className="rounded-[4px] bg-[var(--brand-wash)] px-3 py-2 text-[12.5px] text-[var(--ink-2)]">Password reset will be handled by SPSIL&apos;s identity provider once the platform is connected. For this demo, use one of the accounts below.</p>}
        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[var(--ink-2)]">
          <input type="checkbox" className="accent-[var(--brand)]" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me signed in on this device
        </label>
        <button type="submit" disabled={busy} className="btn btn-primary !h-10 w-full justify-center !text-[14px]">
          {busy ? <><LoaderCircle size={16} className="animate-spin" /> Signing in…</> : <><LockKeyhole size={15} /> Sign in</>}
        </button>
      </form>

      <div className="mt-8 border-t border-[var(--line)] pt-5">
        <div className="mb-2 flex items-baseline justify-between"><h2 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-3)]">Demo accounts</h2><span className="num text-[11.5px] text-[var(--ink-3)]">Password: {DEMO_PASSWORD}</span></div>
        <ul className="grid gap-1.5">
          {demoAccounts.map((a) => {
            const on = email.trim().toLowerCase() === a.email;
            return (
              <li key={a.email}>
                <button type="button" onClick={() => { setEmail(a.email); setPassword(DEMO_PASSWORD); setError(null); }}
                  className={`flex w-full items-center justify-between gap-3 rounded-[4px] border px-3 py-2 text-left hover:border-[#b9c0c9] ${on ? "border-[var(--brand)] bg-[var(--brand-wash)]" : "border-[var(--line)] bg-white"}`}>
                  <span><span className="block text-[13px] font-medium">{a.name}</span><span className="block text-[11.5px] text-[var(--ink-3)]">{a.title}</span></span>
                  {on ? <Check size={15} className="shrink-0 text-[var(--brand)]" /> : <span className="num hidden text-[11.5px] text-[var(--ink-3)] sm:block">{a.email}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[12px] text-[var(--ink-3)]">Choose a role to fill the form, then sign in. Each role has different approval rights.</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="hidden bg-[var(--navy)] text-white lg:block">
        <div className="relative sticky top-0 h-screen overflow-hidden">
        <Image src="/hero-furnace.jpg" alt="" fill priority sizes="55vw" className="object-cover opacity-45" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(10,37,64,.95)_0%,rgba(10,37,64,.55)_55%,rgba(10,37,64,.75)_100%)]" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--amber)]">Prepared for Shreeyam Power &amp; Steel Industries Limited</div>
          <div>
            <h2 className="max-w-md text-[34px] font-semibold leading-[1.12] tracking-[-0.02em]">Connect business demand to production planning.</h2>
            <p className="mt-3 max-w-md text-[15px] text-white/75">Connect operational performance to employee accountability. Build a more intelligent and measurable operating environment.</p>
            <ul className="mt-8 space-y-2.5 text-[14px] text-white/85">
              {["PPC control tower: targets, materials, capacity, weighbridge", "HR performance: KRA/KPI scorecards from SAP data", "Recommendations only — authorised SPSIL staff decide"].map((t) => (
                <li key={t} className="flex gap-2.5"><span className="mt-[8px] h-[5px] w-[5px] shrink-0 bg-[var(--amber)]" />{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/55">Powered by</div>
            <Image src="/scalepods-logo-white.png" alt="ScalePods" width={458} height={76} className="mt-1.5 h-auto w-[130px]" />
          </div>
        </div>
        </div>
      </aside>
      <main className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10">
        <Suspense fallback={null}><LoginForm /></Suspense>
        <p className="mx-auto mt-10 max-w-[400px] text-center text-[11.5px] text-[var(--ink-3)]">
          Demo environment with sample data only. Powered by <a className="font-medium text-[var(--ink-2)] underline" href="https://www.scalepods.co" target="_blank" rel="noreferrer">ScalePods</a>.
        </p>
      </main>
    </div>
  );
}
