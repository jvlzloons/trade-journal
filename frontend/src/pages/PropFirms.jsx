import { ArrowDownLeft, ChevronDown, ChevronUp, HandCoins, Pencil, Plus, ShoppingBag, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { SplitBar } from "../components/charts/SplitBar.jsx";
import { PropEntryForm } from "../components/prop/PropEntryForm.jsx";
import { Button, Card, CardHeader, EmptyState, IconButton, PageHeader, Pill, Stat, cx, statusTone } from "../components/ui/core.jsx";
import { money, plural, pnlTone } from "../lib/format.js";
import { ACCOUNT_STATUSES, isLive, moveEntry, newPayout, newPurchase } from "../lib/propfirm.js";
import { useJournal } from "../state/store.jsx";
import { AnimatedNumber, Presence } from "../components/ui/motion.jsx";

const Line = ({ label, value, tone }) => (
  <div className="flex items-baseline justify-between gap-3 text-sm">
    <span className="text-white/50">{label}</span>
    <span className={cx("font-medium tabular-nums", tone)}>{value}</span>
  </div>
);

function AccountCard({ account, trades, onEdit, onPayout, onStatus }) {
  const live = isLive(account);
  const tradePnl = trades.reduce((a, t) => a + t.pnl, 0);
  return (
    <Card className={cx("flex flex-col transition-opacity duration-500", !live && "opacity-75")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold tracking-tight">{account.label}</h3>
          {account.note && <p className="mt-0.5 line-clamp-2 text-xs text-white/45">{account.note}</p>}
        </div>
        <label className="relative shrink-0">
          <span className="sr-only">Status of {account.label}</span>
          <Pill tone={statusTone[account.status]} className="h-7 pr-6 transition-colors duration-300">
            {account.status}
          </Pill>
          <ChevronDown size={13} className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 opacity-60" />
          <select value={account.status} onChange={(e) => onStatus(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
            {ACCOUNT_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4">
        <div className="text-xs text-white/50">Net result</div>
        <div className={cx("text-3xl font-semibold tracking-tight", pnlTone(account.net))}>
          <AnimatedNumber value={account.net} format={(v) => money(v, { sign: true })} />
        </div>
      </div>

      <div className="mt-4 space-y-1.5 border-t border-white/8 pt-3">
        <Line label="Cost" value={money(account.cost)} />
        <Line label="Paid from profits" value={money(account.fromProfit)} tone={!account.fromProfit && "text-white/35"} />
        <Line label="Paid from own money" value={money(account.fromOwn)} tone={account.fromOwn ? "text-own" : "text-white/35"} />
        <Line label="Payouts received" value={money(account.payouts)} tone={account.payouts ? "text-pos" : "text-white/35"} />
        {trades.length > 0 && <Line label={`Journal: ${plural(trades.length, "trade")}`} value={money(tradePnl, { sign: true })} tone={pnlTone(tradePnl)} />}
      </div>

      <div className="mt-auto flex gap-2 pt-4">
        {live && (
          <Button size="sm" className="flex-1" onClick={onPayout}>
            <HandCoins size={15} />
            Log payout
          </Button>
        )}
        <Button size="sm" className={live ? "" : "flex-1"} onClick={onEdit}>
          <Pencil size={14} />
          Edit
        </Button>
      </div>
    </Card>
  );
}

export default function PropFirms() {
  const { state, dispatch, prop } = useJournal();
  const { rows, accounts, totals } = prop;
  const [draft, setDraft] = useState(null); // { entry, isNew }

  const liveCount = accounts.filter(isLive).length;
  const sorted = useMemo(() => [...accounts].sort((a, b) => Number(isLive(b)) - Number(isLive(a))), [accounts]);
  const tradesByAccount = useMemo(() => {
    const map = {};
    for (const t of state.trades) if (t.accountId) (map[t.accountId] ||= []).push(t);
    return map;
  }, [state.trades]);

  const raw = (id) => state.prop.entries.find((e) => e.id === id);
  const edit = (id) => setDraft({ entry: raw(id), isNew: false });
  const addAccount = () => setDraft({ entry: newPurchase(state.prop.priceList), isNew: true });
  const addPayout = (accountId) => setDraft({ entry: newPayout(accountId ?? sorted[0]?.id), isNew: true });
  const canMove = (id, dir) => moveEntry(state.prop.entries, id, dir) !== state.prop.entries;

  // Profit balance just before the entry being edited (the current balance for a new one).
  const available = draft ? (draft.isNew ? totals.profitBalance : rows.find((r) => r.id === draft.entry.id)?.profitAvailable ?? 0) : 0;

  return (
    <>
      <PageHeader title="Prop Firms" subtitle={`${plural(accounts.length, "account")} · ${liveCount} live · ${accounts.length - liveCount} breached`}>
        <Button onClick={() => addPayout()} disabled={!accounts.length}>
          <HandCoins size={16} />
          Log payout
        </Button>
        <Button variant="primary" onClick={addAccount}>
          <Plus size={17} />
          Add account
        </Button>
      </PageHeader>

      {accounts.length === 0 ? (
        <Card>
          <EmptyState icon={Wallet} title="No prop accounts yet" action={<Button variant="primary" onClick={addAccount}>Add your first account</Button>}>
            Track what each challenge cost, what it paid out, and how much came out of your own pocket.
          </EmptyState>
        </Card>
      ) : (
        <div className="stagger space-y-3 lg:space-y-4">
          {/* Summary */}
          <Card className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-8">
            <div>
              <div className="text-sm font-medium text-white/60">Net profit</div>
              <div className={cx("mt-1 text-5xl font-semibold tracking-tight", pnlTone(totals.net))}>
                <AnimatedNumber value={totals.net} format={(v) => money(v, { sign: true })} />
              </div>
              <div className="mt-1 text-sm text-white/50">Payouts minus everything spent on accounts</div>
            </div>
            <div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
                <Stat label="Total payouts" value={money(totals.payouts, { compact: true })} hint="Gross profit" />
                <Stat label="Total spent" value={money(totals.spent, { compact: true })} hint={plural(accounts.length, "purchase")} />
                <Stat label="Own money in" value={money(totals.fromOwn, { compact: true })} hint="Out of pocket" tone="text-own" />
                <Stat label="Profit left" value={money(totals.profitBalance, { compact: true })} hint="Not yet spent" />
              </div>
              <div className="mt-5">
                <div className="mb-2 text-xs text-white/50">Where the {money(totals.spent, { compact: true })} for accounts came from</div>
                <SplitBar
                  parts={[
                    { label: "Profits", value: totals.fromProfit, display: money(totals.fromProfit), className: "bg-white" },
                    { label: "Own money", value: totals.fromOwn, display: money(totals.fromOwn), className: "bg-own" },
                  ]}
                />
              </div>
            </div>
          </Card>

          {/* Accounts */}
          <div className="stagger grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3">
            {sorted.map((a) => (
              <AccountCard
                key={a.id}
                account={a}
                trades={tradesByAccount[a.id] ?? []}
                onEdit={() => edit(a.id)}
                onPayout={() => addPayout(a.id)}
                onStatus={(status) => dispatch({ type: "prop/status", id: a.id, status })}
              />
            ))}
          </div>

          {/* Timeline */}
          <Card className="p-3 sm:p-5">
            <CardHeader className="px-1.5 sm:px-0" title="Money timeline" aside={<span className="font-normal text-white/40">Oldest first</span>} />
            <p className="mb-3 px-1.5 text-xs leading-relaxed text-white/45 sm:px-0">
              Each account is paid from your profit balance first; anything over comes from your own money. Use the arrows if something happened in a different order.
            </p>
            <ol>
              {rows.map((r, i) => {
                const purchase = r.type === "purchase";
                return (
                  <li key={r.id} className="animate-fade-in flex items-center gap-2 border-t border-white/6 py-2.5 first:border-t-0 sm:gap-3">
                    <span className={cx("flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10", purchase ? "bg-white/6 text-white/70" : "bg-pos/12 text-pos")}>
                      {purchase ? <ShoppingBag size={16} /> : <ArrowDownLeft size={17} />}
                    </span>
                    <button type="button" onClick={() => edit(r.id)} className="min-w-0 flex-1 rounded-lg text-left">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-medium">
                          <span className="text-white/45">{i + 1}. </span>
                          {purchase ? `Bought ${r.label}` : `Payout from ${r.accountLabel}`}
                        </span>
                        {purchase && <Pill tone={statusTone[r.status]}>{r.status}</Pill>}
                      </span>
                      <span className="block text-xs text-white/45">
                        {purchase
                          ? [r.fromProfit > 0 && `${money(r.fromProfit)} from profits`, r.fromOwn > 0 && `${money(r.fromOwn)} own money`].filter(Boolean).join(" + ") || "Free"
                          : "Added to profit balance"}
                        {r.date ? ` · ${r.date}` : ""}
                      </span>
                    </button>
                    <span className="shrink-0 text-right">
                      <span className={cx("block text-sm font-semibold tabular-nums", purchase ? "text-white" : "text-pos")}>{money(purchase ? -r.cost : r.amount, { sign: true })}</span>
                      <span className="block text-[11px] text-white/45 tabular-nums">Balance {money(r.pool, { compact: true })}</span>
                    </span>
                    <span className="flex shrink-0 flex-col">
                      <IconButton label={`Move step ${i + 1} earlier`} size="sm" className="size-7" disabled={!canMove(r.id, -1)} onClick={() => dispatch({ type: "prop/move", id: r.id, dir: -1 })}>
                        <ChevronUp size={16} />
                      </IconButton>
                      <IconButton label={`Move step ${i + 1} later`} size="sm" className="size-7" disabled={!canMove(r.id, 1)} onClick={() => dispatch({ type: "prop/move", id: r.id, dir: 1 })}>
                        <ChevronDown size={16} />
                      </IconButton>
                    </span>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>
      )}

      <Presence show={!!draft}>
        <PropEntryForm key={draft?.entry.id} draft={draft} profitAvailable={available} onClose={() => setDraft(null)} />
      </Presence>
    </>
  );
}
