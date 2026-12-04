import { money, plural } from "../../lib/format.js";
import { cx } from "../ui/core.jsx";

/**
 * Daily profit / loss columns around a zero baseline.
 * Gains are bright and grow up, losses are dim and grow down.
 *
 * data: [{ key, label, pnl, count, title }]
 *   label – text under the column (when `labels`)
 *   title – heading of the hover / focus tooltip
 */
export function PnlBars({ data, height = 160, labels = false, values = false, onSelect, className }) {
  const maxPos = Math.max(0, ...data.map((d) => d.pnl));
  const maxNeg = Math.max(0, ...data.map((d) => -d.pnl));
  const span = maxPos + maxNeg || 1;
  // Share of the plot above the baseline. Keep a little room on the empty side.
  const above = maxPos + maxNeg === 0 ? 0.85 : Math.min(0.92, Math.max(0.08, maxPos / span));
  const dense = data.length > 12;

  return (
    <div className={className}>
      {/* Value labels sit just outside the bars, so leave them room. */}
      <div
        className={cx("relative flex items-stretch", dense ? "gap-0.5 sm:gap-1" : "gap-2", values && maxPos > 0 && "mt-5", values && maxNeg > 0 && "mb-5")}
        style={{ height }}
      >
        <div className="pointer-events-none absolute inset-x-0 h-px bg-white/12" style={{ top: `${above * 100}%` }} />
        {data.map((d, i) => {
          const up = d.pnl >= 0;
          const share = up ? (maxPos ? d.pnl / maxPos : 0) * above : (d.pnl / -maxNeg) * (1 - above);
          const barStyle = up
            ? { bottom: `${(1 - above) * 100}%`, height: d.pnl ? `max(${share * 100}%, 3px)` : "2px" }
            : { top: `${above * 100}%`, height: `max(${share * 100}%, 3px)` };
          const Tag = onSelect && d.count ? "button" : "div";
          const edge = i < 2 ? "left-0" : i > data.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2";
          return (
            <Tag
              key={d.key}
              type={Tag === "button" ? "button" : undefined}
              onClick={Tag === "button" ? () => onSelect(d) : undefined}
              tabIndex={0}
              aria-label={`${d.title}: ${d.count ? `${money(d.pnl, { sign: true })}, ${plural(d.count, "trade")}` : "no trades"}`}
              className="group relative min-w-0 flex-1 rounded-md outline-offset-0"
            >
              <span
                // Bars grow out of the baseline one after another, then ease to new heights.
                style={{ ...barStyle, animationDelay: `${i * (dense ? 14 : 55)}ms` }}
                className={cx(
                  "absolute left-1/2 w-full -translate-x-1/2 transition-[filter,height,top,bottom] duration-500 ease-(--ease-out-soft) group-hover:brightness-125 group-focus-visible:brightness-125",
                  d.count > 0 && (up ? "animate-grow-y origin-bottom" : "animate-grow-y origin-top"),
                  dense ? "max-w-3.5" : "max-w-6",
                  !d.count ? (dense ? "hidden" : "rounded-full bg-white/15") : up ? "bar-pos rounded-t-[4px]" : "bar-neg rounded-b-[4px]"
                )}
              />
              {values && d.count > 0 && (
                <span
                  className="animate-fade-in absolute left-1/2 -translate-x-1/2 text-[11px] whitespace-nowrap text-white/70 tabular-nums [animation-duration:0.5s]"
                  style={{
                    ...(up ? { bottom: `calc(${((1 - above) + share) * 100}% + 4px)` } : { top: `calc(${(above + share) * 100}% + 4px)` }),
                    animationDelay: `${350 + i * 55}ms`,
                  }}
                >
                  {money(d.pnl, { sign: true, compact: true })}
                </span>
              )}
              {/* Tooltip */}
              <span
                role="tooltip"
                className={cx(
                  "glass-bar pointer-events-none absolute -top-2 z-20 hidden -translate-y-full rounded-xl px-2.5 py-1.5 text-left whitespace-nowrap group-hover:block group-hover:animate-zoom-in group-focus-visible:block",
                  edge
                )}
              >
                <span className="block text-sm font-semibold tabular-nums">{d.count ? money(d.pnl, { sign: true }) : "No trades"}</span>
                <span className="block text-[11px] text-white/55">
                  {d.title}
                  {d.count ? ` · ${plural(d.count, "trade")}` : ""}
                </span>
              </span>
            </Tag>
          );
        })}
      </div>
      {labels && (
        <div className={cx("mt-2 flex", dense ? "gap-0.5 sm:gap-1" : "gap-2")}>
          {data.map((d) => (
            <div key={d.key} className="min-w-0 flex-1 truncate text-center text-[11px] text-white/40">
              {d.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
