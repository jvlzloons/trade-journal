/* eslint-disable react-refresh/only-export-components */
/** Small building blocks shared by every screen. */
import { INDICATOR_CLASS, useSlidingIndicator } from "./motion.jsx";

export const cx = (...parts) => parts.filter(Boolean).join(" ");

const BUTTON_VARIANTS = {
  primary: "bg-white text-black hover:bg-white/90 active:bg-white/80 shadow-[0_8px_24px_-8px_rgb(255_255_255/0.45)]",
  glass: "bg-white/8 text-white border border-white/10 hover:bg-white/14 active:bg-white/18",
  ghost: "text-white/70 hover:text-white hover:bg-white/8 active:bg-white/12",
  danger: "bg-neg/12 text-neg border border-neg/25 hover:bg-neg/20 active:bg-neg/25",
  dangerGhost: "text-neg hover:bg-neg/12 active:bg-neg/18",
};
const BUTTON_SIZES = {
  sm: "h-9 px-3.5 text-sm gap-1.5",
  md: "h-11 px-4.5 text-[15px] gap-2",
  lg: "h-12 px-6 text-base gap-2",
};

export function Button({ variant = "glass", size = "md", className, type = "button", children, ...rest }) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-medium whitespace-nowrap",
        "transition duration-150 ease-out active:scale-[0.96]",
        "disabled:pointer-events-none disabled:opacity-40",
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Square icon-only button. `label` is required for screen readers. */
export function IconButton({ label, className, children, size = "md", ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full text-white/70 transition duration-150 ease-out active:scale-90",
        "hover:bg-white/10 hover:text-white active:bg-white/15 disabled:pointer-events-none disabled:opacity-30",
        size === "sm" ? "size-9" : "size-11",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ as: Tag = "section", className, children, ...rest }) {
  return (
    <Tag className={cx("glass rounded-(--radius-card) p-4 sm:p-5", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function CardHeader({ title, aside, className }) {
  return (
    <div className={cx("mb-3 flex items-center justify-between gap-3", className)}>
      <h3 className="text-sm font-medium text-white/60">{title}</h3>
      {aside != null && <div className="text-sm font-semibold tabular-nums">{aside}</div>}
    </div>
  );
}

const PILL_TONES = {
  neutral: "bg-white/8 text-white/75 border-white/10",
  solid: "bg-white text-black border-white",
  pos: "bg-pos/12 text-pos border-pos/20",
  neg: "bg-neg/12 text-neg border-neg/20",
  own: "bg-own/12 text-own border-own/20",
};

export function Pill({ tone = "neutral", className, children }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", PILL_TONES[tone], className)}>
      {children}
    </span>
  );
}

export const statusTone = { Win: "pos", Loss: "neg", BE: "neutral", Eval: "neutral", Passed: "own", Funded: "pos", Breached: "neg" };

export function Field({ label, hint, className, children, as: Tag = "label" }) {
  return (
    <Tag className={cx("block min-w-0", className)}>
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-xs font-medium text-white/50">
        <span>{label}</span>
        {hint && <span className="font-normal text-white/35">{hint}</span>}
      </span>
      {children}
    </Tag>
  );
}

const SEGMENT_THUMB = { default: "bg-white", pos: "bg-pos", neg: "bg-neg" };

/**
 * Thumb-friendly single choice. `options` is a list of strings or
 * { value, label, tone } where tone colours the selected option.
 */
export function Segmented({ value, onChange, options, label, size = "md", className }) {
  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const selected = items.find((o) => o.value === value);
  const [ref, thumb] = useSlidingIndicator(value);
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className={cx("relative grid auto-cols-fr grid-flow-col gap-1 rounded-2xl border border-white/8 bg-white/5 p-1", className)}
    >
      {/* The selected highlight slides between options. */}
      <span aria-hidden="true" className={cx(INDICATOR_CLASS, "rounded-xl shadow-[0_4px_14px_-4px_rgb(0_0_0/0.5)]", SEGMENT_THUMB[selected?.tone ?? "default"])} style={thumb} />
      {items.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            data-active={active}
            onClick={() => onChange(o.value)}
            className={cx(
              "relative rounded-xl px-3 font-medium whitespace-nowrap transition duration-200 active:scale-[0.96]",
              size === "sm" ? "h-8 text-[13px]" : "h-10 text-sm",
              active ? "text-black" : "text-white/55 hover:bg-white/8 hover:text-white"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** A labelled number. Use `big` for the one headline figure of a card. */
export function Stat({ label, value, hint, tone, big, className }) {
  return (
    <div className={cx("min-w-0", className)}>
      <div className="truncate text-xs text-white/50">{label}</div>
      <div className={cx("mt-1 truncate font-semibold tracking-tight", big ? "text-3xl sm:text-4xl" : "text-xl sm:text-2xl", tone)}>{value}</div>
      {hint && <div className="mt-0.5 truncate text-xs text-white/40">{hint}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action, className }) {
  return (
    <div className={cx("flex flex-col items-center justify-center px-4 py-10 text-center", className)}>
      {Icon && (
        <div className="mb-3 flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-white/6 text-white/60">
          <Icon size={22} />
        </div>
      )}
      <div className="font-medium">{title}</div>
      {children && <p className="mt-1 max-w-sm text-sm text-white/50">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-white/50">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
