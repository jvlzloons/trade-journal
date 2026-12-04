/**
 * Trade analytics – pure functions over a list of trades.
 * A trade's result is its `status` (Win | Loss | BE); money comes from `pnl`.
 */
import { WEEKDAYS, dateKey, parseKey, weekdayIndex } from "./dates.js";
import { money, pct } from "./format.js";
import { bareSymbol, marketLabel } from "./symbols.js";

export const byTimeAsc = (a, b) => (a.openTime < b.openTime ? -1 : a.openTime > b.openTime ? 1 : 0);
export const byTimeDesc = (a, b) => byTimeAsc(b, a);

const sum = (list, fn) => list.reduce((a, x) => a + fn(x), 0);
const pnlOf = (t) => Number(t.pnl) || 0;

/**
 * Result in R for trades that have a risk/reward recorded:
 * a win counts as +R:R, a loss as −1R, break-even as 0R.
 */
export function realizedR(trade) {
  const rr = parseFloat(trade.rr);
  if (!Number.isFinite(rr)) return null;
  if (trade.status === "Loss") return -1;
  if (trade.status === "BE") return 0;
  return rr;
}

/** Planned risk/reward from entry, stop and target prices (null if not computable). */
export function plannedRR(entry, stop, target) {
  const [e, s, t] = [entry, stop, target].map(parseFloat);
  if (![e, s, t].every(Number.isFinite)) return null;
  const risk = Math.abs(e - s);
  if (!risk) return null;
  return Math.round((Math.abs(t - e) / risk) * 100) / 100;
}

export function groupByDay(trades) {
  const map = {};
  for (const t of trades) (map[t.dateKey] ||= []).push(t);
  return map;
}

export const tradesBetween = (trades, fromKey, toKey) =>
  trades.filter((t) => (!fromKey || t.dateKey >= fromKey) && (!toKey || t.dateKey <= toKey));

export function summarize(trades) {
  const ordered = [...trades].sort(byTimeAsc);
  const wins = ordered.filter((t) => t.status === "Win");
  const losses = ordered.filter((t) => t.status === "Loss");
  const count = ordered.length;
  const net = sum(ordered, pnlOf);
  const grossWin = sum(ordered, (t) => Math.max(pnlOf(t), 0));
  const grossLoss = sum(ordered, (t) => Math.min(pnlOf(t), 0));
  const decided = wins.length + losses.length;
  const rs = ordered.map(realizedR).filter((r) => r != null);

  // Streaks (break-even trades neither extend nor end a streak).
  let streak = { type: null, count: 0 };
  let maxWinStreak = 0;
  let maxLossStreak = 0;
  for (const t of ordered) {
    if (t.status === "BE") continue;
    streak = streak.type === t.status ? { type: t.status, count: streak.count + 1 } : { type: t.status, count: 1 };
    if (t.status === "Win") maxWinStreak = Math.max(maxWinStreak, streak.count);
    else maxLossStreak = Math.max(maxLossStreak, streak.count);
  }

  // Largest peak-to-trough drop of the running P&L.
  let equity = 0;
  let peak = 0;
  let maxDrawdown = 0;
  for (const t of ordered) {
    equity += pnlOf(t);
    peak = Math.max(peak, equity);
    maxDrawdown = Math.max(maxDrawdown, peak - equity);
  }

  const best = ordered.reduce((b, t) => (!b || pnlOf(t) > pnlOf(b) ? t : b), null);
  const worst = ordered.reduce((w, t) => (!w || pnlOf(t) < pnlOf(w) ? t : w), null);

  return {
    count,
    wins: wins.length,
    losses: losses.length,
    breakeven: count - decided,
    net,
    grossWin,
    grossLoss,
    winRate: decided ? wins.length / decided : null,
    profitFactor: grossLoss < 0 ? grossWin / -grossLoss : grossWin > 0 ? Infinity : null,
    expectancy: count ? net / count : null,
    avgWin: wins.length ? sum(wins, pnlOf) / wins.length : null,
    avgLoss: losses.length ? sum(losses, pnlOf) / losses.length : null,
    avgR: rs.length ? sum(rs, (r) => r) / rs.length : null,
    best,
    worst,
    streak,
    maxWinStreak,
    maxLossStreak,
    maxDrawdown,
    tradingDays: new Set(ordered.map((t) => t.dateKey)).size,
  };
}

/** One point per trading day, oldest first, with the running total. */
export function dailySeries(trades) {
  const byDay = groupByDay(trades);
  let total = 0;
  return Object.keys(byDay)
    .sort()
    .map((key) => {
      const pnl = sum(byDay[key], pnlOf);
      total += pnl;
      return { key, pnl, count: byDay[key].length, total };
    });
}

/** P&L for every calendar day from `fromKey` to `toKey` (days without trades are 0). */
export function dayRange(trades, fromKey, toKey) {
  const byDay = groupByDay(trades);
  const out = [];
  for (let d = parseKey(fromKey); dateKey(d) <= toKey; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const key = dateKey(d);
    const list = byDay[key] ?? [];
    out.push({ key, pnl: sum(list, pnlOf), count: list.length });
  }
  return out;
}

/** Trades grouped by `keyFn` (which may return a string or a list of strings). */
export function breakdown(trades, keyFn) {
  const groups = new Map();
  for (const t of trades) {
    const keys = [keyFn(t)].flat().filter(Boolean);
    for (const k of keys) {
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(t);
    }
  }
  return [...groups.entries()]
    .map(([key, list]) => {
      const s = summarize(list);
      return { key, count: s.count, net: s.net, winRate: s.winRate };
    })
    .sort((a, b) => b.net - a.net);
}

export const breakdowns = {
  // "OANDA:EURUSD" and "EURUSD" are the same instrument.
  symbol: (t) => bareSymbol(t.symbol) || "No symbol",
  market: (t) => marketLabel(t.market),
  weekday: (t) => WEEKDAYS[weekdayIndex(parseKey(t.dateKey))],
  side: (t) => t.side,
  tag: (t) => t.tags ?? [],
  checklist: (t) => t.checklist || null,
};

/** Short, factual observations about the trades given. Most useful first. */
export function insights(trades) {
  const out = [];
  if (trades.length < 3) return out;
  const s = summarize(trades);
  const line = (g) => `${money(g.net, { sign: true })} across ${g.count} trades (${pct(g.winRate)} win rate)`;

  const symbols = breakdown(trades, breakdowns.symbol).filter((g) => g.count >= 2);
  const bestSymbol = symbols[0];
  const worstSymbol = symbols.at(-1);
  if (bestSymbol && bestSymbol.net > 0) out.push({ id: "best-symbol", text: `${bestSymbol.key} is your best symbol: ${line(bestSymbol)}.` });
  if (worstSymbol && worstSymbol !== bestSymbol && worstSymbol.net < 0)
    out.push({ id: "worst-symbol", text: `${worstSymbol.key} is costing you: ${line(worstSymbol)}.` });

  const days = breakdown(trades, breakdowns.weekday).filter((g) => g.count >= 2);
  if (days.length >= 2) {
    const [bestDay, worstDay] = [days[0], days.at(-1)];
    if (bestDay.net > 0 && worstDay.net < 0)
      out.push({
        id: "weekday",
        text: `${bestDay.key} is your strongest day (${money(bestDay.net, { sign: true })}); ${worstDay.key} is your weakest (${money(worstDay.net, { sign: true })}).`,
      });
    else if (bestDay.net > 0) out.push({ id: "weekday", text: `${bestDay.key} is your strongest day: ${line(bestDay)}.` });
  }

  const sides = Object.fromEntries(breakdown(trades, breakdowns.side).map((g) => [g.key, g]));
  if (sides.Long?.count >= 2 && sides.Short?.count >= 2 && Math.sign(sides.Long.net) !== Math.sign(sides.Short.net)) {
    const [good, bad] = sides.Long.net > sides.Short.net ? ["Long", "Short"] : ["Short", "Long"];
    out.push({
      id: "side",
      text: `${good}s are working (${money(sides[good].net, { sign: true })}), ${bad.toLowerCase()}s are not (${money(sides[bad].net, { sign: true })}).`,
    });
  }

  if (s.streak.count >= 3)
    out.push({
      id: "streak",
      text: s.streak.type === "Win" ? `You are on a ${s.streak.count}-trade winning streak.` : `${s.streak.count} losses in a row. A good moment to slow down and review.`,
    });

  return out;
}
