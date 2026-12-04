import { useState } from "react";
import { money } from "../../lib/format.js";
import { cx } from "../ui/core.jsx";

/**
 * Running total over time as a line with a soft wash underneath.
 * points: [{ key, label, value }] oldest first. Hover or drag to read any point.
 */
export function AreaChart({ points, height = 140, className }) {
  const [hover, setHover] = useState(null);
  if (points.length < 2) return null;

  const values = points.map((p) => p.value);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const pad = (max - min) * 0.08 || 1;
  const lo = min - pad;
  const hi = max + pad;
  const x = (i) => (i / (points.length - 1)) * 100;
  const y = (v) => (1 - (v - lo) / (hi - lo)) * 100;

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(2)},${y(p.value).toFixed(2)}`).join(" ");
  const area = `${line} L100,100 L0,100 Z`;
  const active = hover ?? points.length - 1;
  const point = points[active];

  const onMove = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    setHover(Math.round(ratio * (points.length - 1)));
  };

  return (
    <div
      className={cx("relative touch-pan-y select-none", className)}
      style={{ height }}
      onPointerMove={onMove}
      onPointerDown={onMove}
      onPointerLeave={() => setHover(null)}
      role="img"
      aria-label={`Running total from ${points[0].label} to ${points.at(-1).label}, ending at ${money(points.at(-1).value, { sign: true })}`}
    >
      {/* The curve draws itself left to right. */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="animate-reveal-x absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id="area-wash" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {min < 0 && <line x1="0" x2="100" y1={y(0)} y2={y(0)} stroke="rgb(255 255 255 / 0.14)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
        <path d={area} fill="url(#area-wash)" className="transition-[d] duration-700 ease-(--ease-out-soft)" />
        <path
          className="transition-[d] duration-700 ease-(--ease-out-soft)"
          d={line} fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>

      {hover != null && (
        <div className="animate-fade-in pointer-events-none absolute inset-y-0 w-px bg-white/25 transition-[left] duration-150 ease-out" style={{ left: `${x(active)}%` }} />
      )}
      <div
        className="animate-zoom-in pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-[#151518] transition-[left,top] duration-150 ease-out [animation-delay:0.9s]"
        style={{ left: `${x(active)}%`, top: `${y(point.value)}%` }}
      />
      {hover != null && (
        <div
          className={cx(
            "glass-bar animate-fade-in pointer-events-none absolute top-0 z-10 rounded-xl px-2.5 py-1.5 whitespace-nowrap transition-[left] duration-150 ease-out",
            x(active) > 60 ? "-translate-x-[calc(100%+10px)]" : "translate-x-2.5"
          )}
          style={{ left: `${x(active)}%` }}
        >
          <div className="text-sm font-semibold tabular-nums">{money(point.value, { sign: true })}</div>
          <div className="text-[11px] text-white/55">{point.label}</div>
        </div>
      )}
    </div>
  );
}
