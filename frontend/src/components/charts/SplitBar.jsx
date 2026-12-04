import { cx } from "../ui/core.jsx";

/**
 * One whole split into parts, with a legend naming each part.
 * parts: [{ label, value, display, className }]
 */
export function SplitBar({ parts, className }) {
  const shown = parts.filter((p) => p.value > 0);
  const total = shown.reduce((a, p) => a + p.value, 0);
  return (
    <div className={className}>
      <div className="flex h-2 gap-0.5" role="img" aria-label={parts.map((p) => `${p.label} ${p.display}`).join(", ")}>
        {shown.length === 0 && <div className="flex-1 rounded-full bg-white/10" />}
        {shown.map((p, i) => (
          <div
            key={p.label}
            className={cx("animate-grow-x origin-left rounded-full transition-[flex-grow] duration-700 ease-(--ease-out-soft)", p.className)}
            style={{ flex: p.value, animationDelay: `${200 + i * 250}ms` }}
          />
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-white/60">
        {parts.map((p) => (
          <span key={p.label} className="inline-flex items-center gap-1.5">
            <span className={cx("size-2 rounded-full", p.className)} />
            {p.label}
            <span className="font-medium text-white tabular-nums">{p.display}</span>
            {total > 0 && <span className="text-white/40 tabular-nums">{Math.round((p.value / total) * 100)}%</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
