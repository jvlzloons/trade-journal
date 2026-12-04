import { Copy, Pencil, Star, Trash2 } from "lucide-react";
import { useRef } from "react";
import { formatDay, formatTime } from "../../lib/dates.js";
import { money, pnlTone } from "../../lib/format.js";
import { deleteShots } from "../../lib/images.js";
import { marketLabel } from "../../lib/symbols.js";
import { useJournal } from "../../state/store.jsx";
import { useUI } from "../../state/ui-context.js";
import { Sheet } from "../ui/Sheet.jsx";
import { Button, Pill, cx, statusTone } from "../ui/core.jsx";
import { ShotGallery } from "./Screenshots.jsx";

const Fact = ({ label, children }) => (
  <div className="min-w-0 rounded-2xl border border-white/8 bg-white/4 px-3 py-2.5">
    <div className="text-[11px] text-white/45">{label}</div>
    <div className="mt-0.5 truncate text-sm font-medium">{children}</div>
  </div>
);

/** Read-only view of one trade, with edit / duplicate / delete. */
export function TradeViewer({ tradeId, onClose }) {
  const { state, dispatch, prop } = useJournal();
  const { editTrade, addTrade, confirm, toast } = useUI();
  // Keep showing the trade while the sheet animates away after a delete.
  const last = useRef(null);
  const found = state.trades.find((t) => t.id === tradeId);
  if (found) last.current = found;
  const trade = found ?? last.current;
  if (!trade) return null;

  const account = prop.accounts.find((a) => a.id === trade.accountId);

  const remove = async () => {
    const ok = await confirm({
      title: "Delete this trade?",
      message: `${trade.symbol || "This trade"} on ${formatDay(trade.dateKey, { month: "short", day: "numeric" })} and its screenshots will be removed.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    dispatch({ type: "trade/delete", id: trade.id });
    deleteShots(trade.screenshots.map((s) => s.id));
    toast("Trade deleted");
    onClose();
  };

  const duplicate = () => {
    onClose();
    const { market, symbol, side, rr, size, checklist, tags, accountId } = trade;
    addTrade({ market, symbol, side, rr, size, checklist, tags, accountId });
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={trade.symbol || "Trade"}
      subtitle={`${formatDay(trade.dateKey)} · ${formatTime(trade.openTime)}`}
      footer={
        <>
          <Button variant="dangerGhost" onClick={remove} className="mr-auto">
            <Trash2 size={16} />
            Delete
          </Button>
          <Button onClick={duplicate} aria-label="Duplicate">
            <Copy size={16} />
            <span className="hidden sm:inline">Duplicate</span>
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onClose();
              editTrade(trade);
            }}
          >
            <Pencil size={16} />
            Edit
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className={cx("text-4xl font-semibold tracking-tight", pnlTone(trade.pnl))}>{money(trade.pnl, { sign: true })}</div>
            {trade.title && <div className="mt-1 text-sm text-white/60">{trade.title}</div>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Pill tone={statusTone[trade.status]}>{trade.status === "BE" ? "Break-even" : trade.status}</Pill>
            <Pill>{trade.side}</Pill>
            <Pill>{marketLabel(trade.market)}</Pill>
            {trade.rr && <Pill>{trade.rr}R</Pill>}
          </div>
        </div>

        <ShotGallery shots={trade.screenshots} />

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {account && <Fact label="Account">{account.label}</Fact>}
          {trade.checklist && <Fact label="Checklist">{trade.checklist}</Fact>}
          {trade.entry && <Fact label="Entry">{trade.entry}</Fact>}
          {trade.stop && <Fact label="Stop">{trade.stop}</Fact>}
          {trade.target && <Fact label="Target">{trade.target}</Fact>}
          {trade.size && <Fact label="Size">{trade.size}</Fact>}
          <Fact label="Confidence">{trade.confidence} / 5</Fact>
          <Fact label="Rating">
            <span className="inline-flex gap-0.5 align-middle" aria-label={`${trade.rating} of 5 stars`}>
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} size={14} className={i <= trade.rating ? "fill-own text-own" : "text-white/20"} />
              ))}
            </span>
          </Fact>
        </div>

        {trade.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {trade.tags.map((t) => (
              <Pill key={t}>#{t}</Pill>
            ))}
          </div>
        )}

        <div>
          <div className="mb-1.5 text-xs font-medium text-white/50">Notes</div>
          <div className="rounded-2xl border border-white/8 bg-white/4 px-3.5 py-3 text-sm leading-relaxed whitespace-pre-wrap text-white/85">
            {trade.notes || <span className="text-white/35">No notes.</span>}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
