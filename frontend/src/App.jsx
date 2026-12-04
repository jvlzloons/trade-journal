import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell, PAGES } from "./components/layout/AppShell.jsx";
import { TradeForm } from "./components/trades/TradeForm.jsx";
import { TradeViewer } from "./components/trades/TradeViewer.jsx";
import { ConfirmDialog, Toast } from "./components/ui/feedback.jsx";
import { Presence } from "./components/ui/motion.jsx";
import { useHashRoute } from "./hooks/useHashRoute.js";
import { parseKey, startOfMonth, todayKey } from "./lib/dates.js";
import { newTrade } from "./lib/storage.js";
import CalendarPage from "./pages/Calendar.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import PropFirms from "./pages/PropFirms.jsx";
import SettingsPage from "./pages/Settings.jsx";
import Stats from "./pages/Stats.jsx";
import Trades from "./pages/Trades.jsx";
import { JournalProvider } from "./state/store.jsx";
import { UIContext, useUI } from "./state/ui-context.js";

const ROUTES = [...PAGES.map((p) => p.id), "settings"];
const SCREENS = { home: Dashboard, calendar: CalendarPage, trades: Trades, stats: Stats, accounts: PropFirms, settings: SettingsPage };

function UIProvider({ children }) {
  const [route, navigate] = useHashRoute(ROUTES);
  const [draft, setDraft] = useState(null); // { trade, isNew }
  const [viewing, setViewing] = useState(null); // trade id
  const [question, setQuestion] = useState(null); // confirm request
  const [toastMessage, setToastMessage] = useState(null);
  const [anchor, setAnchor] = useState(() => startOfMonth(new Date()));
  const [selectedDay, setSelectedDay] = useState(todayKey);
  const [mode, setMode] = useState("month"); // calendar: month | year
  const answer = useRef(null);
  const toastTimer = useRef(null);

  const confirm = useCallback(
    (request) =>
      new Promise((resolve) => {
        answer.current = resolve;
        setQuestion(request);
      }),
    []
  );
  const onAnswer = (value) => {
    setQuestion(null);
    answer.current?.(value);
  };

  const toast = useCallback((message) => {
    clearTimeout(toastTimer.current);
    setToastMessage(message);
    toastTimer.current = setTimeout(() => setToastMessage(null), 2200);
  }, []);

  const ui = useMemo(
    () => ({
      route,
      navigate,
      confirm,
      toast,
      addTrade: (defaults) => setDraft({ trade: newTrade(defaults), isNew: true }),
      editTrade: (trade) => setDraft({ trade, isNew: false }),
      viewTrade: setViewing,
      calendar: { anchor, setAnchor, selectedDay, setSelectedDay, mode, setMode },
      openDay: (key) => {
        setSelectedDay(key);
        setAnchor(startOfMonth(parseKey(key)));
        setMode("month");
        navigate("calendar");
      },
    }),
    [route, navigate, confirm, toast, anchor, selectedDay, mode]
  );

  // "N" starts a new trade when nothing else is open or focused.
  useEffect(() => {
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "");
      if (e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey || typing) return;
      if (document.querySelector("[data-sheet-panel]")) return;
      e.preventDefault();
      setDraft({ trade: newTrade(), isNew: true });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <UIContext.Provider value={ui}>
      {children}
      <Presence show={!!viewing}>
        <TradeViewer tradeId={viewing} onClose={() => setViewing(null)} />
      </Presence>
      <Presence show={!!draft}>
        <TradeForm key={draft?.trade.id} draft={draft} onClose={() => setDraft(null)} />
      </Presence>
      <Presence show={!!question}>
        <ConfirmDialog request={question} onAnswer={onAnswer} />
      </Presence>
      <Presence show={!!toastMessage}>
        <Toast message={toastMessage} />
      </Presence>
    </UIContext.Provider>
  );
}

function Screen() {
  const { route } = useUI();
  const Page = SCREENS[route] ?? Dashboard;
  // Re-keyed per page so every visit plays the entrance.
  return (
    <div key={route} className="stagger">
      <Page />
    </div>
  );
}

export default function App() {
  return (
    <JournalProvider>
      <UIProvider>
        <AppShell>
          <Screen />
        </AppShell>
      </UIProvider>
    </JournalProvider>
  );
}
