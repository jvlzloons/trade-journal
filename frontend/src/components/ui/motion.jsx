/* eslint-disable react-refresh/only-export-components */
/**
 * Motion helpers. Everything here respects "reduce motion" in the OS settings.
 */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const PresenceContext = createContext({ closing: false });
const OPEN = { closing: false };
const CLOSING = { closing: true };

/** Inside a <Presence>: `closing` is true while the exit animation plays. */
export const usePresence = () => useContext(PresenceContext);

/**
 * Keeps its last children on screen for `exitMs` after `show` turns false,
 * so they can play an exit animation before unmounting.
 */
export function Presence({ show, exitMs = 240, children }) {
  const [mounted, setMounted] = useState(show);
  const last = useRef(children);
  if (show) last.current = children;

  useEffect(() => {
    if (show) {
      setMounted(true);
      return;
    }
    const t = setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : exitMs);
    return () => clearTimeout(t);
  }, [show, exitMs]);

  if (!show && !mounted) return null;
  return <PresenceContext.Provider value={show ? OPEN : CLOSING}>{show ? children : last.current}</PresenceContext.Provider>;
}

const easeOutCubic = (t) => 1 - (1 - t) ** 3;

/**
 * A number that counts to its new value instead of jumping.
 * Counts up from `from` on first render.
 */
export function AnimatedNumber({ value, format, from = 0, duration = 750 }) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : from));
  const current = useRef(shown);

  useEffect(() => {
    const start = current.current;
    if (prefersReducedMotion() || start === value) {
      current.current = value;
      setShown(value);
      return;
    }
    const t0 = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const v = p === 1 ? value : start + (value - start) * easeOutCubic(p);
      current.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return (
    <>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true">{format(shown)}</span>
    </>
  );
}

/**
 * Position of a highlight that slides to the child marked data-active="true".
 * Returns [containerRef, style] – put the style on an absolutely positioned element.
 */
export function useSlidingIndicator(activeKey) {
  const ref = useRef(null);
  const [box, setBox] = useState(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const active = el.querySelector(':scope > [data-active="true"]');
      setBox(active ? { x: active.offsetLeft, y: active.offsetTop, w: active.offsetWidth, h: active.offsetHeight } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const child of el.children) ro.observe(child);
    return () => ro.disconnect();
  }, [activeKey]);

  // Only slide after the first placement, so it doesn't fly in on load.
  useEffect(() => {
    if (!box || ready) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, [box, ready]);

  const style = box
    ? { translate: `${box.x}px ${box.y}px`, width: box.w, height: box.h, transition: ready ? undefined : "none" }
    : { opacity: 0, width: 0, height: 0, transition: ready ? undefined : "none" };
  return [ref, style];
}

/** Classes for the sliding highlight element itself. */
export const INDICATOR_CLASS =
  "pointer-events-none absolute top-0 left-0 transition-[translate,width,height,background-color,opacity] duration-[380ms] ease-(--ease-spring)";
