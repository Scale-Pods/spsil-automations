"use client";
/**
 * Custom form controls that replace the browser-native select element and <input type="date">,
 * so the look and behaviour are identical in every browser and OS.
 * Popups render in a portal (position: fixed), so scrolling panels never clip them.
 */
import clsx from "clsx";
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Children, isValidElement, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as RKeyboardEvent, ReactElement, ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import { TODAY, fmtDateLong, toISO } from "@/lib/format";

/* ------------------------------------------------------------------ popover positioning */
export function usePopover(trigger: RefObject<HTMLElement | null>, open: boolean, onClose: () => void, opts: { minWidth?: number; height: number; align?: "left" | "right" }) {
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; up: boolean } | null>(null);

  /** Measure the trigger and position the popup. Call it from the click handler that opens the popup. */
  const place = () => {
    const el = trigger.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.max(r.width, opts.minWidth ?? 0);
    const spaceBelow = window.innerHeight - r.bottom;
    const up = spaceBelow < Math.min(opts.height, 260) && r.top > spaceBelow;
    let left = opts.align === "right" ? r.right - width : r.left;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    setPos({ top: up ? r.top - 4 : r.bottom + 4, left, width, up });
  };
  const placeRef = useRef(place);
  useEffect(() => {
    placeRef.current = place;
  });

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || trigger.current?.contains(t)) return;
      onClose();
    };
    const reposition = () => placeRef.current();
    const scroll = (e: Event) => {
      if (popRef.current && e.target instanceof Node && popRef.current.contains(e.target)) return;
      placeRef.current();
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("touchstart", down);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", scroll, true);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("touchstart", down);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", scroll, true);
    };
  }, [open, onClose, trigger]);

  const style: React.CSSProperties | undefined = pos
    ? { position: "fixed", left: pos.left, minWidth: pos.width, zIndex: 70, ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }) }
    : undefined;
  return { popRef, style, ready: !!pos, place };
}

export function Portal({ children }: { children: ReactNode }) {
  // Only rendered after a user interaction, so `document` always exists here.
  return typeof document === "undefined" ? null : createPortal(children, document.body);
}

/* ------------------------------------------------------------------ Select */
interface Opt {
  value: string;
  label: ReactNode;
  text: string;
  disabled?: boolean;
}

function textOf(n: ReactNode): string {
  if (n == null || typeof n === "boolean") return "";
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(textOf).join("");
  if (isValidElement(n)) return textOf((n.props as { children?: ReactNode }).children);
  return "";
}

interface SelectProps {
  value: string | number;
  onChange: (e: { target: { value: string } }) => void;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  placeholder?: string;
  title?: string;
}

/** Drop-in for a native select: accepts <option> children and a native-style onChange(e.target.value). */
export function Select({ value, onChange, children, disabled, className, placeholder, title, ...rest }: SelectProps) {
  const options = useMemo<Opt[]>(
    () =>
      Children.toArray(children)
        .filter((c): c is ReactElement<{ value?: string | number; children?: ReactNode; disabled?: boolean }> => isValidElement(c))
        .map((c) => {
          const text = textOf(c.props.children);
          return { value: String(c.props.value ?? text), label: c.props.children, text, disabled: c.props.disabled };
        }),
    [children],
  );
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const typed = useRef({ s: "", t: 0 });
  const close = useCallback(() => setOpen(false), []);
  const { popRef, style, ready, place } = usePopover(btn, open, close, { height: Math.min(options.length * 34 + 8, 280) });
  const current = options.find((o) => o.value === String(value));

  const openMenu = () => {
    const i = options.findIndex((o) => o.value === String(value));
    setActive(i >= 0 ? i : Math.max(0, options.findIndex((o) => !o.disabled)));
    place();
    setOpen(true);
  };
  const choose = (o: Opt) => {
    if (o.disabled) return;
    onChange({ target: { value: o.value } });
    setOpen(false);
    btn.current?.focus();
  };
  const move = (d: 1 | -1, from = active) => {
    let i = from;
    for (let n = 0; n < options.length; n++) {
      i = (i + d + options.length) % options.length;
      if (!options[i].disabled) return i;
    }
    return from;
  };

  useEffect(() => {
    if (open && ready) document.getElementById(`${id}-o${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, ready, id]);

  const onKey = (e: RKeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => move(1, a)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => move(-1, a)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(move(1, -1)); }
    else if (e.key === "End") { e.preventDefault(); setActive(move(-1, 0)); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(options[active]); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
    else if (e.key === "Tab") setOpen(false);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      const now = Date.now();
      typed.current.s = now - typed.current.t > 700 ? e.key.toLowerCase() : typed.current.s + e.key.toLowerCase();
      typed.current.t = now;
      const i = options.findIndex((o) => !o.disabled && o.text.toLowerCase().startsWith(typed.current.s));
      if (i >= 0) setActive(i);
    }
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-o${active}` : undefined}
        aria-label={rest["aria-label"]}
        title={title}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKey}
        className={clsx("field inline-flex cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-not-allowed", open && "!border-[var(--brand)]", className)}
      >
        <span className={clsx("min-w-0 truncate", !current && "text-[var(--ink-3)]")}>{current ? current.label : placeholder ?? "Select…"}</span>
        <ChevronDown size={14} className={clsx("shrink-0 text-[var(--ink-3)] transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <Portal>
          <div
            ref={popRef}
            id={`${id}-list`}
            role="listbox"
            style={style}
            className={clsx("rise max-h-[280px] overflow-y-auto rounded-[6px] border border-[var(--line)] bg-white py-1 shadow-[0_8px_28px_rgba(10,37,64,.16)]", !ready && "invisible")}
          >
            {options.map((o, i) => {
              const sel = o.value === String(value);
              return (
                <div
                  key={o.value + i}
                  id={`${id}-o${i}`}
                  role="option"
                  aria-selected={sel}
                  aria-disabled={o.disabled}
                  onMouseEnter={() => !o.disabled && setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o)}
                  className={clsx("flex cursor-pointer items-center justify-between gap-3 px-3 py-[7px] text-[13px]",
                    o.disabled ? "cursor-not-allowed text-[var(--ink-3)] opacity-60" : "text-[var(--ink)]",
                    i === active && !o.disabled && "bg-[var(--brand-wash)]", sel && "font-semibold text-[var(--brand-ink)]")}
                >
                  <span>{o.label}</span>
                  {sel && <Check size={14} className="shrink-0 text-[var(--brand)]" aria-hidden />}
                </div>
              );
            })}
          </div>
        </Portal>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ DateField */
const DOW = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const parse = (iso: string) => (iso ? new Date(iso + "T00:00:00") : null);

export function DateField({ value, onChange, className, min, max, "aria-label": aria }: { value: string; onChange: (iso: string) => void; className?: string; min?: string; max?: string; "aria-label"?: string }) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const sel = parse(value);
  const [view, setView] = useState(() => new Date((sel ?? TODAY).getFullYear(), (sel ?? TODAY).getMonth(), 1));
  const [focus, setFocus] = useState<string>(value || toISO(TODAY));
  const close = useCallback(() => setOpen(false), []);
  const { popRef, style, ready, place } = usePopover(btn, open, close, { minWidth: 296, height: 340 });
  const todayISO = toISO(TODAY);

  const days = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7; // Monday first
    return Array.from({ length: 42 }, (_, i) => new Date(view.getFullYear(), view.getMonth(), 1 - lead + i));
  }, [view]);

  const openCal = () => {
    const base = parse(value) ?? TODAY;
    setView(new Date(base.getFullYear(), base.getMonth(), 1));
    setFocus(value || todayISO);
    place();
    setOpen(true);
  };
  const disabledDay = (iso: string) => (min && iso < min) || (max && iso > max) || false;
  const pick = (iso: string) => {
    if (disabledDay(iso)) return;
    onChange(iso);
    setOpen(false);
    btn.current?.focus();
  };
  const shift = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
  const onGridKey = (e: RKeyboardEvent) => {
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in map) {
      e.preventDefault();
      const n = shift(parse(focus)!, map[e.key]);
      setFocus(toISO(n));
      setView(new Date(n.getFullYear(), n.getMonth(), 1));
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      const d = parse(focus)!;
      const n = new Date(d.getFullYear(), d.getMonth() + (e.key === "PageUp" ? -1 : 1), d.getDate());
      setFocus(toISO(n));
      setView(new Date(n.getFullYear(), n.getMonth(), 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(focus);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      btn.current?.focus();
    }
  };
  useEffect(() => {
    if (open && ready) (document.getElementById(`${id}-d-${focus}`) as HTMLElement | null)?.focus({ preventScroll: true });
  }, [focus, open, ready, id]);

  const nav = (label: string, onClick: () => void, icon: ReactNode) => (
    <button type="button" aria-label={label} onClick={onClick} className="rounded p-1.5 text-[var(--ink-2)] hover:bg-[#eef0f3]">{icon}</button>
  );

  return (
    <>
      <button ref={btn} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={aria} onClick={() => (open ? setOpen(false) : openCal())}
        className={clsx("field inline-flex cursor-pointer items-center gap-2 text-left", open && "!border-[var(--brand)]", className)}>
        <Calendar size={14} className="shrink-0 text-[var(--ink-3)]" aria-hidden />
        <span className={clsx("num whitespace-nowrap", !sel && "text-[var(--ink-3)]")}>{sel ? fmtDateLong(sel) : "Select date"}</span>
      </button>
      {open && (
        <Portal>
          <div ref={popRef} role="dialog" aria-label="Choose date" style={style}
            className={clsx("rise w-[296px] rounded-[6px] border border-[var(--line)] bg-white p-3 shadow-[0_8px_28px_rgba(10,37,64,.16)]", !ready && "invisible")}>
            <div className="mb-2 flex items-center justify-between">
              <div className="flex">
                {nav("Previous year", () => setView(new Date(view.getFullYear() - 1, view.getMonth(), 1)), <ChevronsLeft size={15} />)}
                {nav("Previous month", () => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1)), <ChevronLeft size={15} />)}
              </div>
              <div className="text-[13px] font-semibold" aria-live="polite">{MONTHS[view.getMonth()]} <span className="num">{view.getFullYear()}</span></div>
              <div className="flex">
                {nav("Next month", () => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1)), <ChevronRight size={15} />)}
                {nav("Next year", () => setView(new Date(view.getFullYear() + 1, view.getMonth(), 1)), <ChevronsRight size={15} />)}
              </div>
            </div>
            <div className="grid grid-cols-7 text-center text-[11px] font-semibold uppercase text-[var(--ink-3)]">{DOW.map((d) => <div key={d} className="py-1">{d}</div>)}</div>
            <div role="grid" className="grid grid-cols-7 gap-y-0.5" onKeyDown={onGridKey}>
              {days.map((d) => {
                const iso = toISO(d);
                const out = d.getMonth() !== view.getMonth();
                const isSel = iso === value;
                const dis = disabledDay(iso);
                return (
                  <button key={iso} id={`${id}-d-${iso}`} type="button" role="gridcell" aria-selected={isSel} aria-label={fmtDateLong(d)} tabIndex={iso === focus ? 0 : -1} disabled={!!dis}
                    onClick={() => pick(iso)}
                    className={clsx("num mx-auto h-8 w-8 rounded-[4px] text-[12.5px]",
                      isSel ? "bg-[var(--brand)] font-semibold text-white" : out ? "text-[#a9b1ba] hover:bg-[#f1f3f5]" : "text-[var(--ink)] hover:bg-[var(--brand-tint)]",
                      iso === todayISO && !isSel && "ring-1 ring-inset ring-[var(--amber)]", dis && "cursor-not-allowed opacity-40")}>
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-[var(--line-soft)] pt-2">
              <button type="button" className="btn btn-sm" onClick={() => pick(todayISO)}>Today</button>
              <span className="text-[11.5px] text-[var(--ink-3)]">Arrow keys to move · Esc to close</span>
            </div>
          </div>
        </Portal>
      )}
    </>
  );
}
