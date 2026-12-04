import { Check } from "lucide-react";
import { Sheet } from "./Sheet.jsx";
import { Button, cx } from "./core.jsx";
import { usePresence } from "./motion.jsx";

/** Yes / no question shown by `useUI().confirm(...)`. */
export function ConfirmDialog({ request, onAnswer }) {
  if (!request) return null;
  return (
    <Sheet
      open
      size="sm"
      onClose={() => onAnswer(false)}
      title={request.title}
      footer={
        <>
          <Button variant="ghost" onClick={() => onAnswer(false)}>
            {request.cancelLabel ?? "Cancel"}
          </Button>
          <Button variant={request.danger ? "danger" : "primary"} onClick={() => onAnswer(true)} autoFocus>
            {request.confirmLabel ?? "Confirm"}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-white/65">{request.message}</p>
    </Sheet>
  );
}

export function Toast({ message }) {
  const { closing } = usePresence();
  if (!message) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] z-[80] flex justify-center px-4 md:bottom-8" role="status" aria-live="polite">
      <div
        key={message}
        className={cx("glass-bar flex items-center gap-2 rounded-full py-2 pr-4 pl-3 text-sm font-medium", closing ? "animate-toast-out" : "animate-toast-in")}
      >
        <Check size={16} className="text-pos" />
        {message}
      </div>
    </div>
  );
}
