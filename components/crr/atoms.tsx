import { Badge, type Tone } from "@/components/ui";
import type { AlertType, Confidence, Tier, Trend } from "@/lib/crr-data";

const alertTone: Record<AlertType, Tone> = { reactivation: "bad", reminder: "brand", restock: "ok", liquidation: "warn", monitor: "neutral" };
export const AlertBadge = ({ a }: { a: AlertType }) => <Badge tone={alertTone[a]}>{a[0].toUpperCase() + a.slice(1)}</Badge>;
const tierTone: Record<Tier, Tone> = { A: "brand", B: "ok", C: "amber", D: "neutral" };
export const TierBadge = ({ t }: { t: Tier }) => <Badge tone={tierTone[t]} dot={false}>Tier {t}</Badge>;
const confTone: Record<Confidence, Tone> = { High: "ok", Medium: "amber", Low: "bad" };
export const ConfBadge = ({ c }: { c: Confidence }) => <Badge tone={confTone[c]}>{c}</Badge>;
export function TrendMark({ t }: { t: Trend }) {
  const up = t === "rising" || t === "strongly_rising", down = t === "falling" || t === "strongly_falling";
  const cls = up ? "text-[var(--ok)]" : down ? "text-[var(--bad)]" : t === "volatile" ? "text-[var(--warn)]" : "text-[var(--ink-2)]";
  return <span className={`inline-flex items-center gap-1 text-[12.5px] font-medium ${cls}`}><span aria-hidden>{up ? "↑" : down ? "↓" : t === "volatile" ? "⇅" : "→"}</span>{t.replace("_", " ")}</span>;
}
export const alertHelp: Record<string, string> = {
  reactivation: "dormant or overdue", reminder: "due in 14 days or less", restock: "rising trend, Tier A/B", liquidation: "declining trend", monitor: "normal cycle",
};
