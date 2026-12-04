import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { TradeRow } from "../components/trades/TradeRow.jsx";
import { Button, Card, IconButton, PageHeader, Segmented, Stat, cx } from "../components/ui/core.jsx";
import { MONTHS, WEEKDAYS, addMonths, dateKey, formatDay, monthCells, startOfMonth, todayKey } from "../lib/dates.js";
import { money, pct, plural, pnlTone } from "../lib/format.js";
import { byTimeAsc, groupByDay, summarize } from "../lib/stats.js";
import { useJournal } from "../state/store.jsx";
import { useUI } from "../state/ui-context.js";

const dayTotal = (list) => list.reduce((a, t) => a + t.pnl, 0);

const Stepper = ({ label, onPrev, onNext, children }) => (
  <div className="flex items-center gap-1">
    <IconButton label={`Previous ${label}`} onClick={onPrev} size="sm" className="glass-bar">
      <ChevronLeft size={18} />
    </IconButton>
    <div className="min-w-36 px-1 text-center text-lg font-semibold tracking-tight sm:min-w-44">{children}</div>
    <IconButton label={`Next ${label}`} onClick={onNext} size="sm" className="glass-bar">
      <ChevronRight size={18} />
    </IconButton>
  </div>
);

function Summary({ trades }) {
  const s = summarize(trades);
  return (
    <div className="grid grid-cols-3 gap-3 sm:gap-6">
      <Stat label="Net P&L" value={money(s.net, { sign: true, compact: true })} tone={pnlTone(s.net)} />
      <Stat label="Trades" value={s.count} hint={s.count ? `${s.tradingDays} trading ${s.tradingDays === 1 ? "day" : "days"}` : undefined} />
      <Stat label="Win rate" value={pct(s.winRate)} hint={s.count ? `${s.wins}W · ${s.losses}L · ${s.breakeven}BE` : undefined} />
    </div>
  );
}

function MonthView({ byDay }) {
  const { calendar, addTrade } = useUI();
  const { anchor, setAnchor, selectedDay, setSelectedDay } = calendar;
  const today = todayKey();
  // Which way the month grid slides: 1 = next month comes in from the right.
  const [direction, setDirection] = useState(0);
  const swipe = useRef(null);
  const step = (dir) => {
    setDirection(dir);
    setAnchor(addMonths(anchor, dir));
  };
  const cells = monthCells(anchor);
  const monthPrefix = dateKey(anchor).slice(0, 7);
  const monthTrades = Object.entries(byDay).filter(([k]) => k.startsWith(monthPrefix)).flatMap(([, list]) => list);
  const selected = (byDay[selectedDay] ?? []).slice().sort(byTimeAsc);

  return (
    <div className="stagger grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-4">
      <Card className="p-3 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Stepper label="month" onPrev={() => step(-1)} onNext={() => step(1)}>
            <span key={monthPrefix} className={cx("inline-block", direction > 0 ? "animate-slide-from-right" : direction < 0 ? "animate-slide-from-left" : "")}>
              {MONTHS[anchor.getMonth()]} <span className="font-normal text-white/45">{anchor.getFullYear()}</span>
            </span>
          </Stepper>
          <Button
            size="sm"
            onClick={() => {
              const now = startOfMonth(new Date());
              setDirection(Math.sign(now - anchor));
              setAnchor(now);
              setSelectedDay(today);
            }}
          >
            Today
          </Button>
        </div>

        <div className="mb-4 rounded-2xl border border-white/8 bg-white/3 p-3 sm:p-4">
          <Summary trades={monthTrades} />
        </div>

        {/* Swipe left / right on the grid to change month. */}
        <div
          key={monthPrefix}
          className={cx("grid touch-pan-y grid-cols-7 gap-1 sm:gap-1.5", direction > 0 ? "animate-slide-from-right" : direction < 0 ? "animate-slide-from-left" : "")}
          onTouchStart={(e) => (swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchEnd={(e) => {
            const s = swipe.current;
            swipe.current = null;
            if (!s) return;
            const dx = e.changedTouches[0].clientX - s.x;
            const dy = e.changedTouches[0].clientY - s.y;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
          }}
        >
          {WEEKDAYS.map((w) => (
            <div key={w} className="pb-1 text-center text-[11px] font-medium text-white/40">
              <span className="sm:hidden">{w[0]}</span>
              <span className="hidden sm:inline">{w}</span>
            </div>
          ))}
          {cells.map((day, i) => {
            if (!day) return <div key={i} />;
            const key = dateKey(day);
            const list = byDay[key] ?? [];
            const total = dayTotal(list);
            const isSelected = key === selectedDay;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDay(key)}
                aria-pressed={isSelected}
                aria-label={`${formatDay(key)}: ${list.length ? `${money(total, { sign: true })}, ${plural(list.length, "trade")}` : "no trades"}`}
                className={cx(
                  "relative flex aspect-square min-h-11 flex-col items-start justify-between rounded-xl border p-1 text-left transition duration-200 active:scale-95 sm:aspect-auto sm:h-24 sm:rounded-2xl sm:p-2",
                  !list.length && "border-white/6 bg-white/3 hover:bg-white/8",
                  list.length > 0 && total > 0 && "border-pos/25 bg-pos/10 hover:bg-pos/16",
                  list.length > 0 && total < 0 && "border-neg/25 bg-neg/10 hover:bg-neg/16",
                  list.length > 0 && total === 0 && "border-white/15 bg-white/8 hover:bg-white/12",
                  isSelected && "ring-2 ring-white ring-offset-0"
                )}
              >
                <span
                  className={cx(
                    "flex size-5 items-center justify-center rounded-full text-[11px] font-medium sm:size-6 sm:text-xs",
                    key === today ? "bg-white text-black" : "text-white/55"
                  )}
                >
                  {day.getDate()}
                </span>
                {list.length > 0 && (
                  <span className="w-full min-w-0">
                    <span className={cx("block truncate text-[10px] leading-tight font-semibold tabular-nums sm:text-sm", pnlTone(total))}>
                      {money(total, { sign: true, compact: true })}
                    </span>
                    <span className="hidden text-[11px] text-white/45 sm:block">{plural(list.length, "trade")}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="lg:sticky lg:top-24">
        <div key={selectedDay} className="animate-fade-in mb-2 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold tracking-tight">{formatDay(selectedDay, { weekday: "long", month: "long", day: "numeric" })}</h2>
            <div className="text-sm text-white/50">
              {selected.length ? (
                <>
                  {plural(selected.length, "trade")} · <span className={cx("font-medium", pnlTone(dayTotal(selected)))}>{money(dayTotal(selected), { sign: true })}</span>
                </>
              ) : (
                "No trades logged"
              )}
            </div>
          </div>
          <Button size="sm" variant={selected.length ? "glass" : "primary"} onClick={() => addTrade({ dateKey: selectedDay })}>
            <Plus size={16} />
            Add
          </Button>
        </div>
        <div key={selectedDay} className="stagger -mx-1.5">
          {selected.map((t) => (
            <TradeRow key={t.id} trade={t} />
          ))}
        </div>
      </Card>
    </div>
  );
}

function YearView({ byDay, onOpenMonth }) {
  const { calendar } = useUI();
  const { anchor, setAnchor } = calendar;
  const year = anchor.getFullYear();
  const yearTrades = Object.entries(byDay).filter(([k]) => k.startsWith(`${year}-`)).flatMap(([, list]) => list);
  // Shade days by size relative to the biggest day of the year.
  const biggest = Math.max(1, ...Object.entries(byDay).filter(([k]) => k.startsWith(`${year}-`)).map(([, list]) => Math.abs(dayTotal(list))));
  const shade = (total) => {
    const level = Math.abs(total) / biggest;
    const step = level > 0.66 ? 2 : level > 0.25 ? 1 : 0;
    if (total > 0) return ["bg-pos/35", "bg-pos/65", "bg-pos"][step];
    if (total < 0) return ["bg-neg/35", "bg-neg/65", "bg-neg"][step];
    return "bg-white/40";
  };

  return (
    <div className="stagger space-y-3 lg:space-y-4">
      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <Stepper label="year" onPrev={() => setAnchor(new Date(year - 1, anchor.getMonth(), 1))} onNext={() => setAnchor(new Date(year + 1, anchor.getMonth(), 1))}>
            {year}
          </Stepper>
        </div>
        <Summary trades={yearTrades} />
      </Card>

      <div key={year} className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {MONTHS.map((name, m) => {
          const first = new Date(year, m, 1);
          const prefix = dateKey(first).slice(0, 7);
          const trades = Object.entries(byDay).filter(([k]) => k.startsWith(prefix)).flatMap(([, list]) => list);
          const net = dayTotal(trades);
          return (
            <Card key={name} as="button" type="button" onClick={() => onOpenMonth(first)} className="p-3 text-left transition duration-300 ease-(--ease-out-soft) hover:-translate-y-1 hover:border-white/25 active:scale-[0.98] sm:p-4" aria-label={`Open ${name} ${year}`}>
              <div className="mb-2.5 flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold">{name.slice(0, 3)}</span>
                <span className={cx("truncate text-xs font-medium tabular-nums", trades.length ? pnlTone(net) : "text-white/30")}>
                  {trades.length ? money(net, { sign: true, compact: true }) : "—"}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-[3px]">
                {monthCells(first).map((day, i) => {
                  if (!day) return <span key={i} />;
                  const list = byDay[dateKey(day)];
                  return <span key={i} className={cx("aspect-square rounded-[4px] transition-colors duration-500", list ? shade(dayTotal(list)) : "bg-white/6")} />;
                })}
              </div>
            </Card>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-white/45">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-pos" /> Profit day</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-neg" /> Loss day</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-white/6" /> No trades</span>
        <span>Stronger colour = bigger day</span>
      </div>
    </div>
  );
}

export default function CalendarPage() {
  const { state } = useJournal();
  const { calendar } = useUI();
  const { mode, setMode } = calendar;
  const byDay = useMemo(() => groupByDay(state.trades), [state.trades]);

  return (
    <>
      <PageHeader title="Calendar">
        <Segmented label="Calendar view" size="sm" value={mode} onChange={setMode} options={[{ value: "month", label: "Month" }, { value: "year", label: "Year" }]} className="w-44" />
      </PageHeader>
      {mode === "year" ? (
        <YearView
          key="year"
          byDay={byDay}
          onOpenMonth={(first) => {
            calendar.setAnchor(first);
            calendar.setSelectedDay(dateKey(first) === dateKey(startOfMonth(new Date())) ? todayKey() : dateKey(first));
            setMode("month");
          }}
        />
      ) : (
        <MonthView key="month" byDay={byDay} />
      )}
    </>
  );
}
