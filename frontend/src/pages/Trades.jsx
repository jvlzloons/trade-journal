import { Plus, Search, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { TradeRow } from "../components/trades/TradeRow.jsx";
import { Button, Card, EmptyState, PageHeader, Segmented, cx } from "../components/ui/core.jsx";
import { relativeDay } from "../lib/dates.js";
import { money, pct, plural, pnlTone } from "../lib/format.js";
import { byTimeDesc, summarize } from "../lib/stats.js";
import { MARKETS } from "../lib/symbols.js";
import { useJournal } from "../state/store.jsx";
import { useUI } from "../state/ui-context.js";

const PAGE = 40;
const OUTCOMES = [
  { value: "all", label: "All" },
  { value: "Win", label: "Wins" },
  { value: "Loss", label: "Losses" },
  { value: "BE", label: "BE" },
];

/** Every trade, newest first, with search and filters. */
export default function Trades() {
  const { state, prop } = useJournal();
  const { addTrade } = useUI();
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState("all");
  const [market, setMarket] = useState("all");
  const [account, setAccount] = useState("all");
  const [limit, setLimit] = useState(PAGE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.trades
      .filter((t) => outcome === "all" || t.status === outcome)
      .filter((t) => market === "all" || t.market === market)
      .filter((t) => account === "all" || (account === "none" ? !t.accountId : t.accountId === account))
      .filter((t) => !q || [t.symbol, t.title, t.notes, t.checklist, ...t.tags].some((v) => v?.toLowerCase().includes(q)))
      .sort(byTimeDesc);
  }, [state.trades, query, outcome, market, account]);

  const summary = summarize(filtered);
  const groups = useMemo(() => {
    const out = [];
    for (const t of filtered.slice(0, limit)) {
      if (out.at(-1)?.key !== t.dateKey) out.push({ key: t.dateKey, trades: [] });
      out.at(-1).trades.push(t);
    }
    return out;
  }, [filtered, limit]);

  const filtering = query || outcome !== "all" || market !== "all" || account !== "all";
  const reset = () => (setQuery(""), setOutcome("all"), setMarket("all"), setAccount("all"));

  return (
    <>
      <PageHeader title="Trades" subtitle={`${plural(state.trades.length, "trade")} in your journal`} />

      <Card className="mb-3 space-y-3 p-3 sm:p-4">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-white/40" />
          <input
            type="search"
            className="field pl-10"
            placeholder="Search symbol, title, tag or note"
            value={query}
            onChange={(e) => (setQuery(e.target.value), setLimit(PAGE))}
            aria-label="Search trades"
          />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[auto_1fr_1fr] sm:items-center">
          <Segmented label="Outcome" size="sm" value={outcome} onChange={setOutcome} options={OUTCOMES} className="sm:w-72" />
          <select className="field" value={market} onChange={(e) => setMarket(e.target.value)} aria-label="Market">
            <option value="all">All markets</option>
            {MARKETS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <select className="field" value={account} onChange={(e) => setAccount(e.target.value)} aria-label="Account">
            <option value="all">All accounts</option>
            <option value="none">No account</option>
            {prop.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {filtered.length > 0 && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-white/50">
          <span>
            {plural(filtered.length, "trade")} · {pct(summary.winRate)} win rate
          </span>
          <span className={cx("font-semibold tabular-nums", pnlTone(summary.net))}>{money(summary.net, { sign: true })}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <Card>
          {filtering ? (
            <EmptyState icon={SearchX} title="No trades match" action={<Button onClick={reset}>Clear filters</Button>}>
              Try a different search or remove a filter.
            </EmptyState>
          ) : (
            <EmptyState
              icon={Plus}
              title="No trades yet"
              action={
                <Button variant="primary" onClick={() => addTrade()}>
                  Log your first trade
                </Button>
              }
            >
              Every trade you log shows up here, searchable by symbol, tag and note.
            </EmptyState>
          )}
        </Card>
      ) : (
        <div className="stagger space-y-3">
          {groups.map((g) => {
            const total = g.trades.reduce((a, t) => a + t.pnl, 0);
            return (
              <Card key={g.key} className="p-2.5 sm:p-3">
                <div className="flex items-center justify-between px-2.5 pt-1 pb-1.5 text-sm">
                  <span className="font-medium text-white/70">{relativeDay(g.key)}</span>
                  <span className={cx("font-medium tabular-nums", pnlTone(total))}>{money(total, { sign: true })}</span>
                </div>
                {g.trades.map((t) => (
                  <TradeRow key={t.id} trade={t} />
                ))}
              </Card>
            );
          })}
          {filtered.length > limit && (
            <div className="flex justify-center pt-1">
              <Button onClick={() => setLimit((n) => n + PAGE)}>Show more ({filtered.length - limit} left)</Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
