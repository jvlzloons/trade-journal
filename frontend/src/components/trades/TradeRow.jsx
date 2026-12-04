import { ArrowDownRight, ArrowUpRight, Image } from "lucide-react";
import { formatTime } from "../../lib/dates.js";
import { money, pnlTone } from "../../lib/format.js";
import { useUI } from "../../state/ui-context.js";
import { cx } from "../ui/core.jsx";

/** One trade in a list. Tapping it opens the trade. */
export function TradeRow({ trade, showDate = false }) {
  const { viewTrade } = useUI();
  const long = trade.side === "Long";
  const detail = [
    showDate ? new Date(trade.openTime).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : null,
    formatTime(trade.openTime),
    trade.title || trade.checklist || trade.tags.map((t) => `#${t}`).join(" "),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <button
      type="button"
      onClick={() => viewTrade(trade.id)}
      className="group flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition duration-150 hover:bg-white/6 active:scale-[0.985] active:bg-white/10"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/6 text-white/80 transition duration-200 group-hover:border-white/20 group-hover:bg-white/10">
        {long ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold tracking-tight">{trade.symbol || "No symbol"}</span>
          <span className="shrink-0 text-xs text-white/45">{trade.side}</span>
          {trade.screenshots.length > 0 && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs text-white/35">
              <Image size={12} />
              {trade.screenshots.length}
            </span>
          )}
        </span>
        <span className="block truncate text-xs text-white/45">{detail}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className={cx("block font-semibold tabular-nums", pnlTone(trade.pnl))}>{money(trade.pnl, { sign: true })}</span>
        <span className="block text-xs text-white/45">
          {trade.status === "BE" ? "Break-even" : trade.status}
          {trade.rr ? ` · ${trade.rr}R` : ""}
        </span>
      </span>
    </button>
  );
}
