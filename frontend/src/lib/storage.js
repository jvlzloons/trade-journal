/**
 * Persistence. Everything except screenshot images lives in one localStorage
 * key; this module also upgrades data saved by earlier versions of the app.
 */
import { dateKey, toLocalInput } from "./dates.js";
import { uid } from "./ids.js";
import { allShots, blobToDataUrl, clearShots, dataUrlToBlob, putShotRecord } from "./images.js";
import { DEFAULT_PRICE_LIST, learnPrice, seedPropData } from "./propfirm.js";
import { guessMarket, normalizeSymbol } from "./symbols.js";

export const STORE_KEY = "trade-journal:v2";
const LEGACY_TRADES_KEY = "trade-journal-no-tailwind-v1";
const LEGACY_PROP_KEY = "trade-journal-propfirms-v1";

export const DEFAULT_CHECKLISTS = ["W1 > H4 > m15", "D1 > H1 > m5", "H4 > m15 > m5", "Orderblock > m5"];
export const STATUSES = ["Win", "Loss", "BE"];
export const SIDES = ["Long", "Short"];

export const defaultSettings = () => ({
  name: "Josh's Journal",
  checklists: [...DEFAULT_CHECKLISTS],
  customSymbols: {}, // { [marketId]: ["SYMBOL", ...] }
});

export function newTrade(overrides = {}) {
  const now = new Date();
  // Adding a trade to another day keeps the current time of day.
  const openTime = overrides.dateKey ? `${overrides.dateKey}T${toLocalInput(now).slice(11)}` : toLocalInput(now);
  return normalizeTrade({ id: uid(), openTime, createdAt: Date.now(), ...overrides, dateKey: undefined });
}

/** Fills in defaults and upgrades trades saved by older versions. */
export function normalizeTrade(raw) {
  const symbol = normalizeSymbol(raw.symbol ?? raw.pair ?? "");
  let opened = new Date(raw.openTime || Date.now());
  if (Number.isNaN(opened.getTime())) opened = new Date();
  let openTime = toLocalInput(opened);
  // Older trades had a separate date field. The calendar used it, so it wins.
  if (raw.dateKey && raw.dateKey !== openTime.slice(0, 10)) openTime = `${raw.dateKey}T${openTime.slice(11)}`;
  const text = (v) => (v == null ? "" : String(v));
  return {
    id: raw.id || uid(),
    openTime,
    dateKey: dateKey(new Date(openTime)),
    title: text(raw.title),
    market: raw.market || guessMarket(symbol),
    symbol,
    status: STATUSES.includes(raw.status) ? raw.status : "Win",
    side: SIDES.includes(raw.side) ? raw.side : "Long",
    pnl: Number(raw.pnl) || 0,
    rr: text(raw.rr),
    entry: text(raw.entry),
    stop: text(raw.stop),
    target: text(raw.target ?? raw.tp),
    size: text(raw.size),
    confidence: Math.min(5, Math.max(1, Number(raw.confidence) || 1)),
    rating: Math.min(5, Math.max(0, Number(raw.rating) || 0)),
    tags: Array.isArray(raw.tags) ? raw.tags.filter(Boolean) : [],
    checklist: text(raw.checklist),
    notes: text(raw.notes),
    accountId: text(raw.accountId),
    // Old screenshots were temporary preview links that died on reload; only stored ones are kept.
    screenshots: Array.isArray(raw.screenshots) ? raw.screenshots.filter((s) => s?.id).map((s) => ({ id: s.id, name: s.name || "screenshot" })) : [],
    createdAt: raw.createdAt || Date.now(),
  };
}

function normalizeProp(raw) {
  const base = raw && Array.isArray(raw.entries) ? raw : seedPropData();
  const entries = base.entries.map((e) => (e.status === "Active" ? { ...e, status: "Eval" } : e));
  let priceList = base.priceList ?? DEFAULT_PRICE_LIST;
  if (!base.priceList) for (const e of entries) priceList = learnPrice(priceList, e);
  return { entries, priceList };
}

export function normalizeState(raw = {}) {
  return {
    version: 2,
    settings: { ...defaultSettings(), ...(raw.settings ?? {}) },
    trades: (Array.isArray(raw.trades) ? raw.trades : []).map(normalizeTrade),
    prop: normalizeProp(raw.prop),
  };
}

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

export function loadState() {
  const saved = read(STORE_KEY);
  if (saved) return normalizeState(saved);
  // First run of this version: bring over data from the previous app, if any.
  return normalizeState({ trades: read(LEGACY_TRADES_KEY)?.trades, prop: read(LEGACY_PROP_KEY) });
}

export function saveState(state) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn("Could not save the journal", err);
    return false;
  }
}

/** Everything, screenshots included, as one JSON-safe object. */
export async function buildBackup(state) {
  const used = new Set(state.trades.flatMap((t) => t.screenshots.map((s) => s.id)));
  const screenshots = [];
  for (const shot of await allShots()) {
    if (!used.has(shot.id)) continue;
    screenshots.push({ id: shot.id, name: shot.name, type: shot.type, dataUrl: await blobToDataUrl(shot.blob) });
  }
  return { app: "trade-journal", version: 2, exportedAt: new Date().toISOString(), state, screenshots };
}

/** Replaces all screenshots with the backup's and returns the state to load. */
export async function restoreBackup(backup) {
  if (backup?.app !== "trade-journal" || !backup.state) throw new Error("This file is not a Trade Journal backup.");
  const state = normalizeState(backup.state);
  await clearShots();
  for (const shot of backup.screenshots ?? []) {
    const blob = await dataUrlToBlob(shot.dataUrl);
    await putShotRecord({ id: shot.id, name: shot.name, type: shot.type, blob, createdAt: Date.now() });
  }
  return state;
}
