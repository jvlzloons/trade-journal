import { ArrowUpRight, NotebookPen, Plus } from "lucide-react";
import { useMemo } from "react";
import { AreaChart } from "../components/charts/AreaChart.jsx";
import { PnlBars } from "../components/charts/PnlBars.jsx";
import { SplitBar } from "../components/charts/SplitBar.jsx";
import { TradeRow } from "../components/trades/TradeRow.jsx";
import { Button, Card, CardHeader, EmptyState, PageHeader, Pill, Stat, cx } from "../components/ui/core.jsx";
import { WEEKDAYS, addDays, dateKey, formatDay, formatTime, startOfWeek, todayKey } from "../lib/dates.js";
import { money, pct, plural, pnlTone, rMultiple, ratio } from "../lib/format.js";
import { isLive } from "../lib/propfirm.js";
import { byTimeAsc, byTimeDesc, dailySeries, dayRange, insights, summarize, tradesBetween } from "../lib/stats.js";
import { useJournal } from "../state/store.jsx";
import { useUI } from "../state/ui-context.js";
import { AnimatedNumber } from "../components/ui/motion.jsx";

const signed = (v) => money(v, { sign: true });

const shortDay = (key) => formatDay(key, { weekday: "short", month: "short", day: "numeric" });

const LinkButton = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className="group inline-flex items-center gap-1 rounded-full text-sm font-medium text-white/80 transition-colors hover:text-white">
    {children}
    <ArrowUpRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
  </button>
);

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Late session" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Dashboard() {
  const { state, prop } = useJournal();
  const { addTrade, navigate, openDay, viewTrade } = useUI();
  const trades = state.trades;

  const d = useMemo(() => {
    const now = new Date();
    const today = todayKey();
    const todays = trades.filter((t) => t.dateKey === today).sort(byTimeAsc);
    const weekStart = startOfWeek(now);
    const week = dayRange(trades, dateKey(weekStart), dateKey(addDays(weekStart, 6))).map((day, i) => ({ ...day, label: WEEKDAYS[i], title: shortDay(day.key) }));
    const from30 = dateKey(addDays(now, -29));
    const last30 = tradesBetween(trades, from30, today);
    const month = dayRange(trades, from30, today).map((day) => ({ ...day, title: shortDay(day.key) }));
    const series = dailySeries(trades);
    const curve = series.length
      ? [{ key: "start", label: "Start", value: 0 }, ...series.map((p) => ({ key: p.key, label: shortDay(p.key), value: p.total }))]
      : [];
    return {
      todays,
      todayPnl: todays.reduce((a, t) => a + t.pnl, 0),
      week,
      weekPnl: week.reduce((a, x) => a + x.pnl, 0),
      month,
      from30,
      s30: summarize(last30),
      all: summarize(trades),
      curve,
      notes: insights(trades),
      recent: [...trades].sort(byTimeDesc).slice(0, 6),
    };
  }, [trades]);

  const live = prop.accounts.filter(isLive).length;

  return (
    <>
      <PageHeader title={greeting()} subtitle={formatDay(todayKey(), { weekday: "long", month: "long", day: "numeric" })} />

      <div className="md:glass-tray stagger grid grid-cols-1 gap-3 md:grid-cols-2 md:rounded-[36px] md:p-3.5 xl:grid-cols-3">
        {/* Today */}
        <Card className="flex min-h-64 flex-col">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-white/60">
            <span className="size-2 rounded-full bg-white shadow-[0_0_0_4px_rgb(255_255_255/0.15)]" />
            Today
          </div>
          <div className={cx("text-5xl font-semibold tracking-tight transition-colors duration-500", pnlTone(d.todayPnl))}>
            <AnimatedNumber value={d.todayPnl} format={signed} />
          </div>
          <div className="mt-1 text-sm text-white/50">{d.todays.length ? plural(d.todays.length, "trade") : "No trades logged yet"}</div>

          {d.todays.length > 0 ? (
            <ol className="mt-4 space-y-1">
              {d.todays.slice(-4).map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => viewTrade(t.id)}
                    className="flex w-full items-center gap-3 rounded-xl px-1.5 py-1.5 text-left text-sm transition duration-150 hover:bg-white/6 active:scale-[0.98]"
                  >
                    <span className="size-2 shrink-0 rounded-full bg-white/80" />
                    <span className="w-16 shrink-0 font-medium tabular-nums">{formatTime(t.openTime)}</span>
                    <span className="min-w-0 flex-1 truncate text-white/65">
                      {t.side} {t.symbol}
                    </span>
                    <span className={cx("font-medium tabular-nums", pnlTone(t.pnl))}>{money(t.pnl, { sign: true })}</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-auto pt-4">
              <Button variant="primary" onClick={() => addTrade()}>
                <Plus size={17} />
                Log a trade
              </Button>
            </div>
          )}
        </Card>

        {/* This week */}
        <Card className="flex min-h-64 flex-col">
          <CardHeader title="This week" aside={
              <span className={pnlTone(d.weekPnl)}>
                <AnimatedNumber value={d.weekPnl} format={signed} />
              </span>
            } />
          <PnlBars data={d.week} labels values height={150} onSelect={(day) => openDay(day.key)} className="mt-auto pt-6" />
        </Card>

        {/* Last 30 days */}
        <Card className="flex min-h-64 flex-col md:col-span-2 xl:col-span-1">
          <CardHeader title="Last 30 days" aside={
              <span className={pnlTone(d.s30.net)}>
                <AnimatedNumber value={d.s30.net} format={signed} />
              </span>
            } />
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Win rate" value={pct(d.s30.winRate)} />
            <Stat label="Avg R" value={rMultiple(d.s30.avgR)} />
            <Stat label="Profit factor" value={ratio(d.s30.profitFactor)} />
          </div>
          <PnlBars data={d.month} height={84} className="mt-auto pt-5" onSelect={(day) => openDay(day.key)} />
          <div className="mt-2 flex justify-between text-[11px] text-white/40">
            <span>{formatDay(d.from30, { month: "short", day: "numeric" })}</span>
            <span>Today</span>
          </div>
        </Card>

        {/* Running total */}
        <Card className="flex min-h-64 flex-col overflow-hidden">
          <CardHeader title="All-time P&L" aside={<span className="font-normal text-white/50">{plural(d.all.count, "trade")}</span>} />
          <div className={cx("text-3xl font-semibold tracking-tight sm:text-4xl", pnlTone(d.all.net))}>
            <AnimatedNumber value={d.all.net} format={signed} />
          </div>
          {d.curve.length >= 2 ? (
            <AreaChart points={d.curve} height={120} className="mt-auto" />
          ) : (
            <p className="mt-auto text-sm text-white/40">Your equity curve appears here once you log trades.</p>
          )}
        </Card>

        {/* Prop firms */}
        <Card className="flex min-h-64 flex-col">
          <CardHeader title="Prop firms" aside={<LinkButton onClick={() => navigate("accounts")}>Open</LinkButton>} />
          <div className={cx("text-3xl font-semibold tracking-tight sm:text-4xl", pnlTone(prop.totals.net))}>
            <AnimatedNumber value={prop.totals.net} format={signed} />
          </div>
          <div className="mt-1 text-sm text-white/50">Net after all account costs</div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Stat label="Profit left" value={money(prop.totals.profitBalance, { compact: true })} />
            <Stat label="Own money" value={money(prop.totals.fromOwn, { compact: true })} />
            <Stat label="Live accounts" value={`${live} / ${prop.accounts.length}`} />
          </div>
          <SplitBar
            className="mt-auto pt-4"
            parts={[
              { label: "From profits", value: prop.totals.fromProfit, display: money(prop.totals.fromProfit, { compact: true }), className: "bg-white" },
              { label: "Own money", value: prop.totals.fromOwn, display: money(prop.totals.fromOwn, { compact: true }), className: "bg-own" },
            ]}
          />
        </Card>

        {/* Notes from the data */}
        <Card className="flex min-h-64 flex-col">
          <div className="mb-4">
            <Pill tone="solid">Journal notes</Pill>
          </div>
          {d.notes.length ? (
            <>
              <p className="animate-fade-in text-xl leading-snug font-medium tracking-tight text-balance [animation-delay:0.45s] [animation-duration:0.7s] sm:text-2xl">
                {d.notes[0].text}
              </p>
              {d.notes[1] && <p className="mt-3 text-sm leading-relaxed text-white/55">{d.notes[1].text}</p>}
            </>
          ) : (
            <p className="text-xl leading-snug font-medium tracking-tight text-balance text-white/80">
              Log a few trades and patterns will show up here: your best symbols, strongest days and streaks.
            </p>
          )}
          <div className="mt-auto flex items-center justify-between pt-4 text-sm text-white/45">
            <span>From {plural(d.all.count, "trade")}</span>
            <LinkButton onClick={() => navigate("stats")}>Open Stats</LinkButton>
          </div>
        </Card>
      </div>

      {/* Recent trades */}
      <Card className="mt-3 md:mt-5">
        <CardHeader title="Recent trades" aside={d.recent.length > 0 && <LinkButton onClick={() => navigate("trades")}>See all</LinkButton>} />
        {d.recent.length ? (
          <div className="-mx-1.5 grid grid-cols-1 gap-x-4 lg:grid-cols-2">
            {d.recent.map((t) => (
              <TradeRow key={t.id} trade={t} showDate />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={NotebookPen}
            title="Your journal is empty"
            action={
              <Button variant="primary" onClick={() => addTrade()}>
                <Plus size={17} />
                Log your first trade
              </Button>
            }
          >
            Forex, crypto, metals or indices. Add the result, a screenshot and a note while it is fresh.
          </EmptyState>
        )}
      </Card>
    </>
  );
}
