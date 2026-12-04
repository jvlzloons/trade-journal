import { describe, expect, it } from "vitest";
import { normalizeState, normalizeTrade } from "../storage.js";
import { guessMarket } from "../symbols.js";

describe("normalizeTrade", () => {
  it("upgrades a trade saved by the first version of the app", () => {
    const old = { id: "1", dateKey: "2025-09-02", openTime: "2025-09-05T14:22", pair: "oanda:eurusd", status: "Win", side: "Short", pnl: 120, rr: 2, tags: ["ny"], screenshots: [{ name: "a.png", url: "blob:x" }] };
    expect(normalizeTrade(old)).toMatchObject({
      id: "1", symbol: "OANDA:EURUSD", market: "forex", dateKey: "2025-09-02", openTime: "2025-09-02T14:22", status: "Win", side: "Short", pnl: 120, rr: "2", tags: ["ny"], screenshots: [], accountId: "",
    });
  });
  it("keeps stored screenshots and derives the day from the time", () => {
    const trade = normalizeTrade({ openTime: "2026-12-04T09:30", symbol: "btcusdt", screenshots: [{ id: "s1", name: "chart.png" }] });
    expect(trade).toMatchObject({ dateKey: "2026-12-04", symbol: "BTCUSDT", market: "crypto", screenshots: [{ id: "s1", name: "chart.png" }] });
  });
});

describe("normalizeState", () => {
  it("renames the old Active status and learns prices from old prop data", () => {
    const state = normalizeState({ prop: { entries: [{ id: "a", type: "purchase", firm: "NewFirm", size: 50000, cost: 300, status: "Active" }] } });
    expect(state.prop.entries[0].status).toBe("Eval");
    expect(state.prop.priceList.NewFirm).toEqual({ 50000: 300 });
    expect(state.settings.checklists.length).toBeGreaterThan(0);
  });
});

describe("guessMarket", () => {
  it.each([
    ["BTCUSDT", "crypto"], ["eth/usd", "crypto"], ["SOL-PERP", "crypto"], ["OANDA:EURUSD", "forex"], ["GBPJPY", "forex"],
    ["XAUUSD", "metals"], ["NAS100", "indices"], ["AAPL", "other"], ["", "other"],
  ])("%s -> %s", (symbol, market) => expect(guessMarket(symbol)).toBe(market));
});
