/**
 * Markets and the symbols suggested for each. Symbols are free text: anything
 * you type is accepted and remembered, these are only shortcuts.
 */
export const MARKETS = [
  {
    id: "forex",
    label: "Forex",
    symbols: ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF", "NZDUSD", "EURJPY", "GBPJPY", "EURGBP"],
  },
  {
    id: "crypto",
    label: "Crypto",
    symbols: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "BNBUSDT", "DOGEUSDT", "ADAUSDT", "AVAXUSDT", "LINKUSDT", "SUIUSDT", "HYPEUSDT", "LTCUSDT"],
  },
  { id: "metals", label: "Metals", symbols: ["XAUUSD", "XAGUSD"] },
  { id: "indices", label: "Indices", symbols: ["NAS100", "US30", "SPX500", "GER40", "UK100", "JPN225"] },
  { id: "other", label: "Other", symbols: [] },
];

export const marketLabel = (id) => MARKETS.find((m) => m.id === id)?.label ?? "Other";

const FIAT = ["USD", "EUR", "GBP", "JPY", "AUD", "NZD", "CAD", "CHF", "SGD", "HKD", "MXN", "ZAR", "SEK", "NOK", "CNH", "TRY", "PLN"];
const CRYPTO_BASES = [
  "BTC", "XBT", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "AVAX", "LINK", "SUI", "HYPE", "LTC", "DOT", "TRX", "TON",
  "MATIC", "POL", "SHIB", "PEPE", "UNI", "ATOM", "NEAR", "APT", "ARB", "OP", "INJ", "TIA", "SEI", "WIF", "BONK", "AAVE", "BCH", "XLM", "FIL", "ENA", "TAO",
];
const CRYPTO_QUOTES = ["USDT", "USDC", "BUSD", "FDUSD", "PERP"];

/** "binance: btc / usdt " -> "BINANCE:BTC/USDT" */
export const normalizeSymbol = (s) => String(s ?? "").toUpperCase().replace(/\s+/g, "");

/** Letters and digits only, without an "EXCHANGE:" prefix: "OANDA:EUR/USD" -> "EURUSD" */
export const bareSymbol = (s) => normalizeSymbol(s).split(":").pop().replace(/[^A-Z0-9]/g, "");

/** Best guess of the market for a typed symbol. */
export function guessMarket(symbol) {
  const s = bareSymbol(symbol);
  if (!s) return "other";
  for (const m of MARKETS) if (m.symbols.includes(s)) return m.id;
  if (/^XA[UG]/.test(s) || /^(GOLD|SILVER)/.test(s)) return "metals";
  if (CRYPTO_QUOTES.some((q) => s.endsWith(q))) return "crypto";
  if (s.length === 6 && FIAT.includes(s.slice(0, 3)) && FIAT.includes(s.slice(3))) return "forex";
  if (CRYPTO_BASES.some((base) => s.startsWith(base))) return "crypto";
  if (/^(NAS|NDX|US30|US500|SPX|DJI|GER|DAX|UK100|JPN|NQ|ES|YM)\d*/.test(s)) return "indices";
  return "other";
}

/** Preset + your own symbols for a market, without duplicates. */
export function symbolsFor(marketId, customSymbols = {}) {
  const preset = MARKETS.find((m) => m.id === marketId)?.symbols ?? [];
  return [...new Set([...(customSymbols[marketId] ?? []), ...preset])];
}
