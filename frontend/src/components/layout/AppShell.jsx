import { BarChart3, CalendarDays, Home, List, Plus, Settings, Wallet } from "lucide-react";
import { useJournal } from "../../state/store.jsx";
import { useUI } from "../../state/ui-context.js";
import { Button, IconButton, cx } from "../ui/core.jsx";

/* eslint-disable-next-line react-refresh/only-export-components */
export const PAGES = [
  { id: "home", label: "Home", long: "Dashboard", icon: Home },
  { id: "calendar", label: "Calendar", long: "Calendar", icon: CalendarDays },
  { id: "trades", label: "Trades", long: "Trades", icon: List },
  { id: "stats", label: "Stats", long: "Stats", icon: BarChart3 },
  { id: "accounts", label: "Props", long: "Prop Firms", icon: Wallet },
];

const Brand = ({ name, onClick }) => (
  <button type="button" onClick={onClick} className="flex min-w-0 items-center gap-2.5 rounded-full pr-2">
    <span className="flex size-8 shrink-0 items-end justify-center gap-[3px] rounded-[10px] border border-white/15 bg-white/8 pb-[7px]">
      <span className="h-2 w-[3px] rounded-full bg-white/45" />
      <span className="h-3 w-[3px] rounded-full bg-white/70" />
      <span className="h-4 w-[3px] rounded-full bg-white" />
    </span>
    <span className="truncate text-[17px] font-semibold tracking-tight">{name}</span>
  </button>
);

/** Page frame: top navigation on tablets and up, bottom tabs + add button on phones. */
export function AppShell({ children }) {
  const { route, navigate, addTrade } = useUI();
  const { state } = useJournal();

  return (
    <div className="min-h-dvh">
      <div className="app-backdrop" />

      {/* Top bar */}
      <header className="pt-safe sticky top-0 z-30">
        <div className="mx-auto flex h-14 w-full max-w-[1400px] items-center gap-3 px-4 sm:px-6 md:h-18 lg:px-8">
          <Brand name={state.settings.name || "Trade Journal"} onClick={() => navigate("home")} />

          <nav aria-label="Main" className="glass-bar mx-auto hidden items-center gap-0.5 rounded-full p-1 md:flex">
            {PAGES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate(p.id)}
                aria-current={route === p.id ? "page" : undefined}
                className={cx(
                  "h-9 rounded-full px-3.5 text-sm font-medium transition-colors lg:px-4.5",
                  route === p.id ? "bg-white text-black" : "text-white/65 hover:bg-white/8 hover:text-white"
                )}
              >
                {p.long}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <IconButton
              label="Settings"
              onClick={() => navigate("settings")}
              className={cx("glass-bar md:size-10", route === "settings" && "text-white")}
            >
              <Settings size={19} />
            </IconButton>
            <Button variant="primary" size="sm" className="ml-1 h-10 px-4 max-md:hidden" onClick={() => addTrade()}>
              <Plus size={17} />
              Log trade
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1400px] px-4 pt-2 pb-[calc(env(safe-area-inset-bottom)+7.5rem)] sm:px-6 md:pt-4 md:pb-16 lg:px-8">{children}</main>

      {/* Phone: add button + tab bar */}
      <button
        type="button"
        aria-label="Log trade"
        onClick={() => addTrade()}
        className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-30 flex size-14 items-center justify-center rounded-full bg-white text-black shadow-[0_12px_32px_-6px_rgb(255_255_255/0.45)] transition-transform active:scale-95 md:hidden"
      >
        <Plus size={26} />
      </button>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="glass-bar mx-auto grid max-w-md grid-cols-5 rounded-[26px] p-1.5">
          {PAGES.map((p) => {
            const active = route === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate(p.id)}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex h-13 flex-col items-center justify-center gap-0.5 rounded-[20px] text-[11px] font-medium transition-colors",
                  active ? "bg-white/14 text-white" : "text-white/50 active:bg-white/8"
                )}
              >
                <p.icon size={20} strokeWidth={active ? 2.3 : 1.9} />
                {p.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
