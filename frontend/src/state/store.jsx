/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import { computePropStats, learnPrice, moveEntry } from "../lib/propfirm.js";
import { loadState, saveState } from "../lib/storage.js";
import { MARKETS, bareSymbol } from "../lib/symbols.js";

/** Remember symbols that aren't in the built-in lists so they're one tap away next time. */
function learnSymbol(settings, trade) {
  if (!trade.symbol) return settings;
  const known = MARKETS.find((m) => m.id === trade.market)?.symbols ?? [];
  const mine = settings.customSymbols[trade.market] ?? [];
  if (known.includes(bareSymbol(trade.symbol)) || mine.includes(trade.symbol)) return settings;
  return { ...settings, customSymbols: { ...settings.customSymbols, [trade.market]: [trade.symbol, ...mine] } };
}

const upsert = (list, item) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);

export function reducer(state, action) {
  switch (action.type) {
    case "trade/save":
      return {
        ...state,
        trades: upsert(state.trades, action.trade),
        settings: learnSymbol(state.settings, action.trade),
      };
    case "trade/delete":
      return { ...state, trades: state.trades.filter((t) => t.id !== action.id) };

    case "prop/save":
      return {
        ...state,
        prop: {
          entries: upsert(state.prop.entries, action.entry),
          priceList: learnPrice(state.prop.priceList, action.entry),
        },
      };
    case "prop/delete": {
      // Deleting an account also removes its payouts and unlinks its trades.
      const entries = state.prop.entries.filter((e) => e.id !== action.id && e.accountId !== action.id);
      const trades = state.trades.map((t) => (t.accountId === action.id ? { ...t, accountId: "" } : t));
      return { ...state, trades, prop: { ...state.prop, entries } };
    }
    case "prop/status":
      return {
        ...state,
        prop: { ...state.prop, entries: state.prop.entries.map((e) => (e.id === action.id ? { ...e, status: action.status } : e)) },
      };
    case "prop/move":
      return { ...state, prop: { ...state.prop, entries: moveEntry(state.prop.entries, action.id, action.dir) } };
    case "prop/prices":
      return { ...state, prop: { ...state.prop, priceList: action.priceList } };

    case "settings/update":
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case "state/replace":
      return action.state;
    default:
      return state;
  }
}

const JournalContext = createContext(null);

export function JournalProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const prop = useMemo(() => computePropStats(state.prop.entries), [state.prop.entries]);
  const value = useMemo(() => ({ state, dispatch, prop }), [state, prop]);

  return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>;
}

/** { state, dispatch, prop } – `prop` is the computed prop-firm ledger. */
export const useJournal = () => useContext(JournalContext);
