import { describe, expect, it } from "vitest";
import { computePropStats, isValidOrder, learnPrice, moveEntry, seedPropData } from "../propfirm.js";

const buy = (id, cost, extra = {}) => ({ id, type: "purchase", firm: "Firm", size: 10000, cost, funding: "auto", status: "Eval", ...extra });
const pay = (id, accountId, amount) => ({ id, type: "payout", accountId, amount });

describe("computePropStats", () => {
  it("pays from the profit balance first and the rest from own money", () => {
    const { rows, totals } = computePropStats([buy("a", 39), pay("p", "a", 100), buy("b", 176)]);
    expect(rows[0]).toMatchObject({ fromProfit: 0, fromOwn: 39 });
    expect(rows[2]).toMatchObject({ fromProfit: 100, fromOwn: 76, pool: 0 });
    expect(totals).toEqual({ spent: 215, fromProfit: 100, fromOwn: 115, payouts: 100, net: -115, profitBalance: 0 });
  });

  it("leaves the profit balance alone for own-money purchases", () => {
    const { rows, totals } = computePropStats([buy("a", 39), pay("p", "a", 100), buy("b", 50, { funding: "own" })]);
    expect(rows[2]).toMatchObject({ fromProfit: 0, fromOwn: 50 });
    expect(totals.profitBalance).toBe(100);
  });

  it("numbers accounts of the same firm and size", () => {
    const { accounts } = computePropStats([buy("a", 10), buy("b", 10), buy("c", 10, { size: 5000 })]);
    expect(accounts.map((a) => a.label)).toEqual(["Firm 10K #1", "Firm 10K #2", "Firm 5K"]);
  });

  it("matches the recorded history", () => {
    expect(computePropStats(seedPropData().entries).totals).toEqual({ spent: 608, fromProfit: 548, fromOwn: 60, payouts: 645, net: 37, profitBalance: 97 });
  });
});

describe("ordering", () => {
  const entries = [buy("a", 39), pay("p", "a", 100), buy("b", 176)];
  it("never lets a payout come before its account", () => {
    expect(isValidOrder(entries)).toBe(true);
    expect(moveEntry(entries, "p", -1)).toBe(entries);
  });
  it("moves entries when the order stays valid", () => {
    expect(moveEntry(entries, "b", -1).map((e) => e.id)).toEqual(["a", "b", "p"]);
    expect(moveEntry(entries, "b", 1)).toBe(entries);
  });
});

describe("learnPrice", () => {
  it("remembers the price of a new firm and size", () => {
    expect(learnPrice({ Firm: { 5000: 39 } }, buy("x", 148, { firm: "Breakout", size: 25000 }))).toEqual({ Firm: { 5000: 39 }, Breakout: { 25000: 148 } });
  });
});
