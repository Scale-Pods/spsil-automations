"use client";
import { useState } from "react";

export function usePaged<T>(rows: T[], size = 12) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const cur = Math.min(page, pages);
  return { page: cur, pages, setPage, slice: rows.slice((cur - 1) * size, cur * size), size, total: rows.length };
}
export function Pager({ p }: { p: { page: number; pages: number; setPage: (n: number) => void; total: number; size: number } }) {
  if (p.pages <= 1) return <div className="border-t border-[var(--line-soft)] px-4 py-2 text-[12px] text-[var(--ink-3)]">{p.total} record{p.total === 1 ? "" : "s"}</div>;
  return (
    <div className="flex items-center justify-between border-t border-[var(--line-soft)] px-4 py-2.5 text-[12.5px] text-[var(--ink-2)]">
      <span>{(p.page - 1) * p.size + 1}–{Math.min(p.total, p.page * p.size)} of {p.total}</span>
      <div className="flex gap-1.5"><button className="btn btn-sm" disabled={p.page === 1} onClick={() => p.setPage(p.page - 1)}>Previous</button><span className="num self-center px-1">{p.page} / {p.pages}</span><button className="btn btn-sm" disabled={p.page === p.pages} onClick={() => p.setPage(p.page + 1)}>Next</button></div>
    </div>
  );
}
