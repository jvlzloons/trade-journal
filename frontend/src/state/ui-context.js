import { createContext, useContext } from "react";

/**
 * App-wide UI actions:
 *   route, navigate(route)
 *   addTrade(defaults?), editTrade(trade), viewTrade(id)
 *   confirm({ title, message, confirmLabel, danger }) -> Promise<boolean>
 *   toast(message)
 *   calendar: { anchor, setAnchor, selectedDay, setSelectedDay }, openDay(dateKey)
 */
export const UIContext = createContext(null);
export const useUI = () => useContext(UIContext);
