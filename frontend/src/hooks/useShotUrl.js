import { useEffect, useState } from "react";
import { shotUrl } from "../lib/images.js";

/** Object URL for a stored screenshot (null while loading or if it is missing). */
export function useShotUrl(id) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let alive = true;
    setUrl(null);
    shotUrl(id).then((u) => alive && setUrl(u)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);
  return url;
}
