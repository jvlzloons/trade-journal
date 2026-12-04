import { useCallback, useEffect, useState } from "react";

const read = () => window.location.hash.replace(/^#\/?/, "").split("?")[0] || "home";

/** Tiny hash router: the page survives a refresh and the back button works. */
export function useHashRoute(valid) {
  const [route, setRoute] = useState(read);

  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const navigate = useCallback((to) => {
    window.location.hash = to === "home" ? "/" : `/${to}`;
    window.scrollTo({ top: 0 });
  }, []);

  return [valid.includes(route) ? route : "home", navigate];
}
