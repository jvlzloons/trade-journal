import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconButton, cx } from "./core.jsx";
import { usePresence } from "./motion.jsx";

let openSheets = 0;

const WIDTHS = { sm: "md:max-w-md", md: "md:max-w-2xl", lg: "md:max-w-3xl" };
const isPhone = () => window.matchMedia("(max-width: 47.99rem)").matches;

/**
 * Modal surface: a bottom sheet on phones (drag the top edge down to close),
 * a centred dialog on larger screens. `footer` stays pinned under the
 * scrolling content. Render it inside <Presence> to get the exit animation.
 */
export function Sheet({ open, onClose, title, subtitle, footer, size = "md", children }) {
  const { closing } = usePresence();
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const closingRef = useRef(closing);
  closingRef.current = closing;

  // Drag-to-dismiss state.
  const drag = useRef(null); // { startY, startT, active }
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!open) return;
    openSheets += 1;
    document.body.style.overflow = "hidden";
    const previous = document.activeElement;
    panelRef.current?.focus({ preventScroll: true });

    const onKey = (e) => {
      // Only the top-most sheet reacts to Escape.
      if (e.key !== "Escape" || closingRef.current) return;
      const panels = document.querySelectorAll("[data-sheet-panel]");
      if (panels[panels.length - 1] === panelRef.current) {
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      openSheets -= 1;
      if (openSheets === 0) document.body.style.overflow = "";
      previous?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  const onPointerDown = (e) => {
    if (closing || !isPhone() || e.button > 0) return;
    drag.current = { startY: e.clientY, startT: performance.now(), active: false, id: e.pointerId };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.startY;
    if (!d.active) {
      if (dy < 8) return;
      // Past a small threshold it becomes a drag (so taps on buttons still work).
      d.active = true;
      setDragging(true);
      e.currentTarget.setPointerCapture?.(d.id);
    }
    // Resist dragging upward.
    setDragY(dy > 0 ? dy : dy / 4);
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.active) return;
    setDragging(false);
    const dy = e.clientY - d.startY;
    const velocity = dy / Math.max(1, performance.now() - d.startT);
    const height = panelRef.current?.offsetHeight ?? 600;
    if (dy > Math.min(140, height * 0.3) || (dy > 30 && velocity > 0.6)) {
      onClose();
      // If the close was held back (e.g. "Discard changes?"), spring back
      // into place instead of staying half-dragged.
      requestAnimationFrame(() => {
        if (!closingRef.current) setDragY(0);
      });
    } else setDragY(0);
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div
        className={cx("absolute inset-0 bg-black/65 backdrop-blur-[3px]", closing ? "animate-fade-out" : "animate-fade-in")}
        style={dragY > 0 ? { opacity: Math.max(0.25, 1 - dragY / 500) } : undefined}
        onClick={closing ? undefined : onClose}
      />
      <div
        ref={panelRef}
        data-sheet-panel={closing ? undefined : ""}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        style={{
          transform: dragY ? `translateY(${dragY}px)` : undefined,
          transition: dragging ? "none" : "transform 0.4s var(--ease-out-soft)",
        }}
        className={cx(
          "glass-sheet relative flex max-h-[94dvh] w-full flex-col rounded-t-[28px] outline-none md:max-h-[88dvh] md:rounded-[28px]",
          closing ? "animate-sheet-down pointer-events-none md:animate-pop-out" : "animate-sheet-up md:animate-pop-in",
          WIDTHS[size]
        )}
      >
        {/* Drag handle + header: the grab area on phones. */}
        <div
          className="shrink-0 touch-none md:touch-auto"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20 md:hidden" />
          <header className="flex items-center justify-between gap-3 px-5 pt-2 pb-3 md:px-6 md:pt-5">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold tracking-tight">{title}</h2>
              {subtitle && <div className="truncate text-sm text-white/50">{subtitle}</div>}
            </div>
            <IconButton label="Close" onClick={onClose} className="-mr-2">
              <X size={20} />
            </IconButton>
          </header>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 md:px-6 md:pb-6">{children}</div>
        {footer && (
          <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-white/8 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6 md:pb-4">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body
  );
}
