const MINUS = "−";

/**
 * money(186)                 -> "$186.00"
 * money(-60, {sign:true})    -> "−$60.00"
 * money(186, {sign:true})    -> "+$186.00"
 * money(12400, {compact:1})  -> "$12.4K"
 */
export function money(n, { sign = false, compact = false } = {}) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  let body;
  if (compact) {
    if (abs >= 10000) body = `${(abs / 1000).toFixed(1).replace(/\.0$/, "")}K`;
    else body = abs.toLocaleString(undefined, { maximumFractionDigits: abs < 100 && !Number.isInteger(abs) ? 2 : 0 });
  } else {
    body = abs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  const prefix = v < 0 ? MINUS : sign && v > 0 ? "+" : "";
  return `${prefix}$${body}`;
}

export const pct = (x) => (x == null || !Number.isFinite(x) ? "—" : `${Math.round(x * 100)}%`);

export const ratio = (x, digits = 2) => {
  if (x == null || Number.isNaN(x)) return "—";
  if (!Number.isFinite(x)) return "∞";
  return x.toFixed(digits).replace(/\.?0+$/, "") || "0";
};

export const rMultiple = (x) => {
  if (x == null || !Number.isFinite(x)) return "—";
  return `${x < 0 ? MINUS : ""}${ratio(Math.abs(x))}R`;
};

/** Text colour for a profit / loss value. */
export const pnlTone = (n) => (n > 0 ? "text-pos" : n < 0 ? "text-neg" : "text-white/70");

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
