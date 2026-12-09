"use client";
import { X } from "lucide-react";
import { useEffect } from "react";
import type { ReactNode } from "react";

export function Drawer({ open, onClose, title, sub, children, width = 560 }: { open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; children: ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-[#0a2540]/40" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : "Details"} style={{ maxWidth: width }} className="absolute inset-y-0 right-0 flex w-full flex-col border-l border-[var(--line)] bg-white shadow-[-12px_0_40px_rgba(10,37,64,.18)]">
        <header className="flex items-start justify-between gap-3 border-b border-[var(--line-soft)] px-5 py-4">
          <div className="min-w-0"><h2 className="truncate text-[16px] font-semibold">{title}</h2>{sub && <div className="mt-0.5 text-[12.5px] text-[var(--ink-3)]">{sub}</div>}</div>
          <button className="rounded p-1 text-[var(--ink-3)] hover:bg-[#eef0f3]" onClick={onClose} aria-label="Close"><X size={17} /></button>
        </header>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}
