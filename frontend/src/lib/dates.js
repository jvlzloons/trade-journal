export const pad = (n) => String(n).padStart(2, "0");

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Local calendar day as "YYYY-MM-DD". */
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => dateKey(new Date());
export const parseKey = (k) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
export const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
/** Weeks start on Monday. */
export const weekdayIndex = (d) => (d.getDay() + 6) % 7;
export const startOfWeek = (d) => addDays(d, -weekdayIndex(d));

/** Value for <input type="datetime-local">, in local time. */
export const toLocalInput = (d) => `${dateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Days of a month padded with nulls so every row is a full Mon–Sun week. */
export function monthCells(anchor) {
  const first = startOfMonth(anchor);
  const cells = Array(weekdayIndex(first)).fill(null);
  for (let d = 1; d <= endOfMonth(anchor).getDate(); d++) {
    cells.push(new Date(anchor.getFullYear(), anchor.getMonth(), d));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export const formatDay = (key, opts = { weekday: "long", month: "long", day: "numeric", year: "numeric" }) =>
  parseKey(key).toLocaleDateString(undefined, opts);

export const formatTime = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};

/** "Today", "Yesterday" or "Wed, Dec 2". */
export function relativeDay(key) {
  const today = todayKey();
  if (key === today) return "Today";
  if (key === dateKey(addDays(new Date(), -1))) return "Yesterday";
  const sameYear = key.slice(0, 4) === today.slice(0, 4);
  return formatDay(key, { weekday: "short", month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}
