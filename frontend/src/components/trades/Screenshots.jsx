import { ChevronLeft, ChevronRight, ImageOff, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useShotUrl } from "../../hooks/useShotUrl.js";
import { IconButton, cx } from "../ui/core.jsx";
import { Presence, usePresence } from "../ui/motion.jsx";

/** A stored screenshot as a cover-fit thumbnail. */
export function ShotThumb({ shot, onClick, className, children }) {
  const url = useShotUrl(shot.id);
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      aria-label={onClick ? `Open ${shot.name}` : undefined}
      className={cx("relative block aspect-video overflow-hidden rounded-2xl border border-white/10 bg-white/5", className)}
    >
      {url ? (
        <img src={url} alt={shot.name} loading="lazy" className="size-full object-cover" />
      ) : (
        <span className="flex size-full items-center justify-center text-white/25">
          <ImageOff size={20} />
        </span>
      )}
      {children}
    </Tag>
  );
}

function LightboxImage({ shot }) {
  const url = useShotUrl(shot.id);
  return url ? <img src={url} alt={shot.name} className="animate-zoom-in max-h-full max-w-full rounded-lg object-contain shadow-2xl" /> : null;
}

/** Full-screen viewer. Arrow keys or swipe to move, Escape to close. */
export function Lightbox({ shots, index, onIndex, onClose }) {
  const { closing } = usePresence();
  const startX = useRef(null);
  const many = shots.length > 1;
  const step = useCallback((d) => onIndex((index + d + shots.length) % shots.length), [index, shots.length, onIndex]);

  useEffect(() => {
    if (closing) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, step, closing]);

  return createPortal(
    // data-sheet-panel keeps the sheet underneath from also closing on Escape.
    <div
      data-sheet-panel={closing ? undefined : ""}
      role="dialog"
      aria-modal="true"
      aria-label="Screenshot"
      className={cx(
        "fixed inset-0 z-[70] flex flex-col bg-black/92 backdrop-blur-md",
        closing ? "animate-fade-out pointer-events-none" : "animate-fade-in"
      )}
      onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (startX.current ?? 0);
        if (many && Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
      }}
    >
      <div className="pt-safe flex items-center justify-between px-3 py-2">
        <span className="px-2 text-sm text-white/60 tabular-nums">
          {index + 1} / {shots.length}
        </span>
        <IconButton label="Close" onClick={onClose}>
          <X size={22} />
        </IconButton>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-2 pb-4 sm:px-16" onClick={onClose}>
        <div className="flex size-full items-center justify-center" onClick={(e) => e.stopPropagation()}>
          <LightboxImage key={shots[index].id} shot={shots[index]} />
        </div>
      </div>
      {many && (
        <>
          <IconButton label="Previous" onClick={() => step(-1)} className="glass-bar absolute top-1/2 left-3 -translate-y-1/2 max-sm:hidden">
            <ChevronLeft size={22} />
          </IconButton>
          <IconButton label="Next" onClick={() => step(1)} className="glass-bar absolute top-1/2 right-3 -translate-y-1/2 max-sm:hidden">
            <ChevronRight size={22} />
          </IconButton>
        </>
      )}
    </div>,
    document.body
  );
}

/** Thumbnail grid that opens the lightbox. */
export function ShotGallery({ shots, className }) {
  const [open, setOpen] = useState(null);
  if (!shots?.length) return null;
  return (
    <>
      <div className={cx("grid grid-cols-2 gap-2 sm:grid-cols-3", className)}>
        {shots.map((s, i) => (
          <ShotThumb
            key={s.id}
            shot={s}
            onClick={() => setOpen(i)}
            className="transition duration-200 hover:scale-[1.02] hover:border-white/30 active:scale-[0.98]"
          />
        ))}
      </div>
      <Presence show={open != null} exitMs={260}>
        <Lightbox shots={shots} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
      </Presence>
    </>
  );
}
