import { BarChart3 } from "lucide-react";
import { useMemo, useState } from "react";
import { AreaChart } from "../components/charts/AreaChart.jsx";
import { Button, Card, CardHeader, EmptyState, PageHeader, Segmented, Stat, cx } from "../components/ui/core.jsx";
import { addDays, dateKey, formatDay, todayKey } from "../lib/dates.js";
import { money, pct, plural, pnlTone, rMultiple, ratio } from "../lib/format.js";
import { breakdown, breakdowns, dailySeries, summarize, tradesBetween } from "../lib/stats.js";
import { MARKETS } from "../lib/symbols.js";
import { useJournal } from "../state/store.jsx";
import { useUI } from "../state/ui-context.js";
import { AnimatedNumber } from "../components/ui/motion.jsx";

const PERIODS = [
  { value: "7", label: "7D" },
  { value: "30", label: "30D" },
  { value: "90", label: "90D" },
  { value: "ytd", label: "YTD" },
  { value: "all", label: "All" },
];

function periodStart(period) {
  if (period === "all") return null;
  if (period === "ytd") return `${new Date().getFullYear()}-01-01`;
  return dateKey(addDays(new Date(), -(Number(period) - 1)));
}

/** Ranked list with a thin bar showing each group's share of the biggest result. */
function Breakdown({ title, rows, limit = 6 }) {
  const [all, setAll] = useState(false);
  if (!rows.length) return null;
  const max = Math.max(...rows.map((r) => Math.abs(r.net)), 1);
  const shown = all ? rows : rows.slice(0, limit);
  return (
    <Card>
      <CardHeader title={title} />
      <ul className="space-y-3">
        {shown.map((r) => (
          <li key={r.key}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium">{r.key}</span>
              <span className="shrink-0 text-xs text-white/45">
                {plural(r.count, "trade")} · {pct(r.winRate)}
              </span>
              <span className={cx("ml-auto shrink-0 font-semibold tabular-nums", pnlTone(r.net))}>{money(r.net, { sign: true })}</span>
            </div>
            <div className="mt-1.5 h-1 rounded-full bg-white/6">
              <div
                className={cx("animate-grow-x h-full origin-left rounded-full transition-[width] duration-700 ease-(--ease-out-soft)", r.net >= 0 ? "bar-pos" : "bar-neg")}
                style={{ width: `${Math.max(2, (Math.abs(r.net) / max) * 100)}%`, animationDelay: `${150 + shown.indexOf(r) * 60}ms` }}
              />
            </div>
          </li>
        ))}
      </ul>
      {rows.length > limit && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 text-sm font-medium text-white/60 hover:text-white">
          {all ? "Show less" : `Show all ${rows.length}`}
        </button>
      )}
    </Card>
  );
}

export default function Stats() {
  const { state } = useJournal();
  const { addTrade, viewTrade } = useUI();
  const [period, setPeriod] = useState("30");
  const [market, setMarket] = useState("all");

  const d = useMemo(() => {
    const trades = tradesBetween(state.trades, periodStart(period), todayKey()).filter((t) => market === "all" || t.market === market);
    const series = dailySeries(trades);
    return {
      trades,
      s: summarize(trades),
      curve: series.length ? [{ key: "start", label: "Start", value: 0 }, ...series.map((p) => ({ key: p.key, label: formatDay(p.key, { month: "short", day: "numeric" }), value: p.total }))] : [],
      by: Object.fromEntries(Object.entries(breakdowns).map(([k, fn]) => [k, breakdown(trades, fn)])),
    };
  }, [state.trades, period, market]);
  const { s } = d;

  const TradeLink = ({ trade }) =>
    trade ? (
      <button type="button" onClick={() => viewTrade(trade.id)} className="underline decoration-white/25 underline-offset-2 hover:decoration-white">
        {trade.symbol}
      </button>
    ) : null;

  return (
    <>
      <PageHeader title="Stats" subtitle="How your trading is really going" />

      {/* Filters scope everything below. */}
      <div className="mb-3 flex flex-wrap items-center gap-2 sm:mb-4">
        <Segmented label="Period" size="sm" value={period} onChange={setPeriod} options={PERIODS} className="w-full sm:w-80" />
        <select className="field w-full sm:w-44" value={market} onChange={(e) => setMarket(e.target.value)} aria-label="Market">
          <option value="all">All markets</option>
          {MARKETS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {s.count === 0 ? (
        <Card>
          <EmptyState
            icon={BarChart3}
            title="Nothing to measure yet"
            action={
              <Button variant="primary" onClick={() => addTrade()}>
                Log a trade
              </Button>
            }
          >
            No trades in this period. Pick a longer period or log a trade.
          </EmptyState>
        </Card>
      ) : (
        // Changing the period replays the entrance so the new numbers read as new.
        <div key={`${period}-${market}`} className="stagger space-y-3 lg:space-y-4">
          <div className="stagger grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
            <Card className="flex flex-col overflow-hidden lg:col-span-2">
              <CardHeader title="Net P&L" aside={<span className="font-normal text-white/50">{plural(s.count, "trade")} · {plural(s.tradingDays, "trading day")}</span>} />
              <div className={cx("text-5xl font-semibold tracking-tight", pnlTone(s.net))}>
                <AnimatedNumber value={s.net} format={(v) => money(v, { sign: true })} />
              </div>
              {d.curve.length >= 2 && <AreaChart points={d.curve} height={170} className="mt-4" />}
            </Card>
            <Card className="grid grid-cols-2 content-start gap-x-4 gap-y-5">
              <Stat label="Win rate" value={pct(s.winRate)} hint={`${s.wins}W · ${s.losses}L · ${s.breakeven}BE`} />
              <Stat label="Profit factor" value={ratio(s.profitFactor)} hint="Gross win ÷ gross loss" />
              <Stat label="Expectancy" value={money(s.expectancy ?? 0, { sign: true })} hint="Average per trade" tone={pnlTone(s.expectancy ?? 0)} />
              <Stat label="Avg R" value={rMultiple(s.avgR)} hint="Win = +R:R, loss = −1R" />
              <Stat label="Avg win" value={s.avgWin == null ? "—" : money(s.avgWin)} />
              <Stat label="Avg loss" value={s.avgLoss == null ? "—" : money(s.avgLoss)} />
            </Card>
          </div>

          <Card className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="Best trade" value={money(s.best.pnl, { sign: true, compact: true })} hint={<TradeLink trade={s.best} />} />
            <Stat label="Worst trade" value={money(s.worst.pnl, { sign: true, compact: true })} hint={<TradeLink trade={s.worst} />} />
            <Stat label="Max drawdown" value={money(-s.maxDrawdown, { compact: true })} hint="Peak to trough" />
            <Stat label="Current streak" value={s.streak.count ? `${s.streak.count} ${s.streak.type === "Win" ? "W" : "L"}` : "—"} />
            <Stat label="Best win streak" value={s.maxWinStreak} />
            <Stat label="Worst loss streak" value={s.maxLossStreak} />
          </Card>

          <div className="stagger grid grid-cols-1 gap-3 md:grid-cols-2 lg:gap-4 xl:grid-cols-3">
            <Breakdown title="By symbol" rows={d.by.symbol} />
            <Breakdown title="By weekday" rows={d.by.weekday} limit={7} />
            <Breakdown title="By market" rows={d.by.market} />
            <Breakdown title="Long vs short" rows={d.by.side} />
            <Breakdown title="By checklist" rows={d.by.checklist} />
            <Breakdown title="By tag" rows={d.by.tag} />
          </div>
        </div>
      )}
    </>
  );
}
