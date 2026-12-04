import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { IconButton, cx } from "./core.jsx";

let openSheets = 0;

const WIDTHS = { sm: "md:max-w-md", md: "md:max-w-2xl", lg: "md:max-w-3xl" };

/**
 * Modal surface: a bottom sheet on phones, a centred dialog on larger screens.
 * `footer` stays pinned under the scrolling content.
 */
export function Sheet({ open, onClose, title, subtitle, footer, size = "md", children }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    openSheets += 1;
    document.body.style.overflow = "hidden";
    const previous = document.activeElement;
    panelRef.current?.focus();

    const onKey = (e) => {
      // Only the top-most sheet reacts to Escape.
      if (e.key !== "Escape") return;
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
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div className="animate-fade-in absolute inset-0 bg-black/65 backdrop-blur-[3px]" onClick={onClose} />
      <div
        ref={panelRef}
        data-sheet-panel
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cx(
          "glass-sheet animate-sheet-up md:animate-pop-in relative flex max-h-[94dvh] w-full flex-col rounded-t-[28px] outline-none md:max-h-[88dvh] md:rounded-[28px]",
          WIDTHS[size]
        )}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/20 md:hidden" />
        <header className="flex shrink-0 items-center justify-between gap-3 px-5 pt-2 pb-3 md:px-6 md:pt-5">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold tracking-tight">{title}</h2>
            {subtitle && <div className="truncate text-sm text-white/50">{subtitle}</div>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-2">
            <X size={20} />
          </IconButton>
        </header>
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
