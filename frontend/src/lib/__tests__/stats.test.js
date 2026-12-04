import { describe, expect, it } from "vitest";
import { breakdown, breakdowns, dailySeries, insights, plannedRR, realizedR, summarize } from "../stats.js";

const t = (day, status, pnl, extra = {}) => ({
  id: `${day}-${pnl}`, dateKey: `2026-12-${day}`, openTime: `2026-12-${day}T10:00`, status, pnl, side: "Long", symbol: "BTCUSDT", market: "crypto", rr: "2", tags: [], ...extra,
});

describe("summarize", () => {
  const s = summarize([t("01", "Win", 200), t("02", "Loss", -100), t("03", "BE", 0), t("04", "Win", 100), t("05", "Loss", -50)]);
  it("computes the headline numbers", () => {
    expect(s).toMatchObject({ count: 5, wins: 2, losses: 2, breakeven: 1, net: 150, winRate: 0.5, profitFactor: 2, expectancy: 30, avgWin: 150, avgLoss: -75 });
  });
  it("counts R as +R:R for wins, -1 for losses and 0 for break-even", () => {
    expect(s.avgR).toBeCloseTo((2 - 1 + 0 + 2 - 1) / 5);
    expect(realizedR({ status: "Win", rr: "" })).toBeNull();
  });
  it("tracks streaks and drawdown", () => {
    expect(s.streak).toEqual({ type: "Loss", count: 1 });
    expect(s.maxWinStreak).toBe(1);
    expect(s.maxDrawdown).toBe(100);
  });
  it("handles no trades", () => {
    expect(summarize([])).toMatchObject({ count: 0, net: 0, winRate: null, profitFactor: null, expectancy: null });
  });
});

describe("series and breakdowns", () => {
  const trades = [t("01", "Win", 200), t("01", "Loss", -50), t("02", "Win", 30, { symbol: "OANDA:EURUSD", market: "forex" }), t("03", "Loss", -20, { symbol: "EURUSD", market: "forex" })];
  it("keeps a running total per day", () => {
    expect(dailySeries(trades).map((p) => [p.key, p.pnl, p.total])).toEqual([["2026-12-01", 150, 150], ["2026-12-02", 30, 180], ["2026-12-03", -20, 160]]);
  });
  it("groups a symbol with and without its exchange prefix", () => {
    expect(breakdown(trades, breakdowns.symbol).map((g) => [g.key, g.count, g.net])).toEqual([["BTCUSDT", 2, 150], ["EURUSD", 2, 10]]);
  });
  it("only speaks up with enough trades", () => {
    expect(insights(trades.slice(0, 2))).toEqual([]);
    expect(insights(trades)[0].text).toContain("BTCUSDT is your best symbol");
  });
});

describe("plannedRR", () => {
  it("derives risk/reward from price levels", () => {
    expect(plannedRR("100", "95", "110")).toBe(2);
    expect(plannedRR("100", "100", "110")).toBeNull();
    expect(plannedRR("", "95", "110")).toBeNull();
  });
});
