/**
 * Prop firm account tracker – money math (no React, no storage).
 *
 * The ledger is a chronological list of entries (oldest first):
 *   purchase: { id, type: "purchase", firm, size, cost, funding, status, date, note }
 *   payout:   { id, type: "payout", accountId, amount, date, note }
 *
 * Funding rule: a purchase is paid from the unspent payout ("profit") balance
 * first, and anything over that balance comes from your own money.
 * Set funding: "own" on a purchase to pay it entirely from your own money.
 */
import { uid } from "./ids.js";

// Challenge prices per firm, keyed by account size. New prices are learned
// automatically whenever an account is saved.
export const DEFAULT_PRICE_LIST = {
  The5ers: { 5000: 39, 10000: 69, 25000: 176 },
  Breakout: { 25000: 148 },
};

// Eval = still in the challenge, Passed = challenge passed, waiting on funded account.
export const ACCOUNT_STATUSES = ["Eval", "Passed", "Funded", "Breached"];
export const isLive = (account) => account.status !== "Breached";

const round2 = (n) => Math.round(n * 100) / 100;

export const sizeLabel = (size) => {
  const n = Number(size) || 0;
  return n >= 1000 && Number.isInteger(n / 1000) ? `${n / 1000}K` : n.toLocaleString();
};

export const newPurchase = (priceList = DEFAULT_PRICE_LIST, firm = Object.keys(priceList)[0] ?? "") => {
  const sizes = Object.keys(priceList[firm] ?? {});
  const size = Number(sizes.at(-1) ?? 25000);
  return {
    id: uid(),
    type: "purchase",
    firm,
    size,
    cost: priceList[firm]?.[size] ?? 0,
    funding: "auto",
    status: "Eval",
    date: "",
    note: "",
  };
};

export const newPayout = (accountId = "") => ({
  id: uid(),
  type: "payout",
  accountId,
  amount: "",
  date: "",
  note: "",
});

/** Remember the price paid for a firm + size so it shows up as a shortcut next time. */
export function learnPrice(priceList, entry) {
  if (entry.type !== "purchase" || !entry.firm || !(Number(entry.size) > 0)) return priceList;
  return { ...priceList, [entry.firm]: { ...priceList[entry.firm], [Number(entry.size)]: Number(entry.cost) || 0 } };
}

/** A payout can never sit above the purchase of the account that paid it. */
export function isValidOrder(entries) {
  const bought = new Set();
  for (const e of entries) {
    if (e.type === "purchase") bought.add(e.id);
    else if (!bought.has(e.accountId)) return false;
  }
  return true;
}

/** Move an entry one step earlier (-1) or later (+1). Returns the same list if not allowed. */
export function moveEntry(entries, id, dir) {
  const i = entries.findIndex((e) => e.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= entries.length) return entries;
  const next = [...entries];
  [next[i], next[j]] = [next[j], next[i]];
  return isValidOrder(next) ? next : entries;
}

// Josh's history so far, in the order it happened.
export function seedPropData() {
  const a5k = uid();
  const a25k = uid();
  const a10k = uid();
  const a25k2 = uid();
  const buy = (id, size, status, note, firm = "The5ers") => ({
    id,
    type: "purchase",
    firm,
    size,
    cost: DEFAULT_PRICE_LIST[firm][size],
    funding: "auto",
    status,
    date: "",
    note,
  });
  return {
    priceList: DEFAULT_PRICE_LIST,
    entries: [
      buy(a5k, 5000, "Breached", "First account. Paid out $400, then breached"),
      { id: uid(), type: "payout", accountId: a5k, amount: 400, date: "", note: "First payout" },
      buy(a25k, 25000, "Breached", "Bought with the 5K payout. Breached, no profit"),
      buy(a10k, 10000, "Funded", "Bought with the 5K payout. Paid out $245"),
      buy(a25k2, 25000, "Eval", "Rest of the payout + own money"),
      { id: uid(), type: "payout", accountId: a10k, amount: 245, date: "", note: "10K payout" },
      buy(uid(), 25000, "Eval", "Paid with the 10K payout", "Breakout"),
    ],
  };
}

/**
 * Walks the ledger in order and works out where every dollar came from.
 * Returns:
 *   rows     – each entry plus fromProfit / fromOwn / profit balance after it
 *   accounts – one per purchase, with payouts received and net result
 *   totals   – spent, fromProfit, fromOwn, payouts, net, profitBalance
 */
export function computePropStats(entries) {
  // Pass 1: labels ("The5ers 25K #2" when the same firm + size was bought twice).
  const sameKind = {};
  for (const e of entries) {
    if (e.type !== "purchase") continue;
    const key = `${e.firm}|${e.size}`;
    sameKind[key] = (sameKind[key] || 0) + 1;
  }
  const seen = {};
  const accounts = new Map();
  for (const e of entries) {
    if (e.type !== "purchase") continue;
    const key = `${e.firm}|${e.size}`;
    seen[key] = (seen[key] || 0) + 1;
    const base = `${e.firm} ${sizeLabel(e.size)}`;
    const label = sameKind[key] > 1 ? `${base} #${seen[key]}` : base;
    accounts.set(e.id, {
      ...e,
      label,
      cost: Number(e.cost) || 0,
      fromProfit: 0,
      fromOwn: 0,
      payouts: 0,
      net: 0,
    });
  }

  // Pass 2: run through the money in order.
  let pool = 0;
  const totals = { spent: 0, fromProfit: 0, fromOwn: 0, payouts: 0 };
  const rows = entries.map((e) => {
    if (e.type === "purchase") {
      const acc = accounts.get(e.id);
      const cost = acc.cost;
      const fromProfit = e.funding === "own" ? 0 : round2(Math.min(cost, pool));
      const fromOwn = round2(cost - fromProfit);
      pool = round2(pool - fromProfit);
      acc.fromProfit = fromProfit;
      acc.fromOwn = fromOwn;
      totals.spent += cost;
      totals.fromProfit += fromProfit;
      totals.fromOwn += fromOwn;
      return { ...e, label: acc.label, cost, fromProfit, fromOwn, profitAvailable: round2(pool + fromProfit), pool };
    }
    const amount = Number(e.amount) || 0;
    const acc = accounts.get(e.accountId);
    if (acc) acc.payouts += amount;
    totals.payouts += amount;
    const before = pool;
    pool = round2(pool + amount);
    return { ...e, amount, accountLabel: acc?.label ?? "Deleted account", profitAvailable: before, pool };
  });

  for (const acc of accounts.values()) acc.net = round2(acc.payouts - acc.cost);

  return {
    rows,
    accounts: [...accounts.values()],
    totals: {
      spent: round2(totals.spent),
      fromProfit: round2(totals.fromProfit),
      fromOwn: round2(totals.fromOwn),
      payouts: round2(totals.payouts),
      net: round2(totals.payouts - totals.spent),
      profitBalance: pool,
    },
  };
}
