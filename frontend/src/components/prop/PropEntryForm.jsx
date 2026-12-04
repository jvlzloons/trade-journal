import { Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { money } from "../../lib/format.js";
import { ACCOUNT_STATUSES, sizeLabel } from "../../lib/propfirm.js";
import { useJournal } from "../../state/store.jsx";
import { useUI } from "../../state/ui-context.js";
import { Sheet } from "../ui/Sheet.jsx";
import { Button, Field, Segmented, cx } from "../ui/core.jsx";

const FUNDING = [
  { value: "auto", label: "Profits first" },
  { value: "own", label: "Own money only" },
];

/**
 * Add / edit an account purchase or a payout.
 * `draft` is { entry, isNew }; `profitAvailable` is the profit balance just before this entry.
 */
export function PropEntryForm({ draft, profitAvailable, onClose }) {
  const { state, dispatch, prop } = useJournal();
  const { confirm, toast } = useUI();
  const formId = useId();
  const [e, setE] = useState(draft.entry);
  const set = (key, value) => setE((prev) => ({ ...prev, [key]: value }));

  const isPurchase = e.type === "purchase";
  const priceList = state.prop.priceList;
  const firms = Object.keys(priceList);
  const prices = priceList[e.firm] ?? {};

  const cost = Number(e.cost) || 0;
  const fromProfit = e.funding === "own" ? 0 : Math.min(cost, profitAvailable);
  const fromOwn = cost - fromProfit;

  const canSave = isPurchase ? e.firm.trim() && Number(e.size) > 0 && cost >= 0 : e.accountId && Number(e.amount) > 0;

  const save = (ev) => {
    ev.preventDefault();
    if (!canSave) return;
    const entry = isPurchase ? { ...e, firm: e.firm.trim(), size: Number(e.size), cost } : { ...e, amount: Number(e.amount) };
    dispatch({ type: "prop/save", entry });
    toast(isPurchase ? (draft.isNew ? "Account added" : "Account updated") : draft.isNew ? "Payout logged" : "Payout updated");
    onClose();
  };

  const remove = async () => {
    const payouts = isPurchase ? state.prop.entries.filter((x) => x.accountId === e.id).length : 0;
    const ok = await confirm({
      title: isPurchase ? "Delete this account?" : "Delete this payout?",
      message: isPurchase
        ? payouts
          ? `Its ${payouts} payout${payouts > 1 ? "s" : ""} will be deleted too, and the totals will be recalculated.`
          : "The totals will be recalculated without it."
        : "The totals will be recalculated without it.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    dispatch({ type: "prop/delete", id: e.id });
    toast(isPurchase ? "Account deleted" : "Payout deleted");
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      size="md"
      title={`${draft.isNew ? (isPurchase ? "Add" : "Log") : "Edit"} ${isPurchase ? "account" : "payout"}`}
      footer={
        <>
          {!draft.isNew && (
            <Button variant="dangerGhost" onClick={remove} className="mr-auto">
              <Trash2 size={16} />
              Delete
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={formId} disabled={!canSave} className="min-w-24">
            Save
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={save} className="space-y-4">
        {isPurchase ? (
          <>
            <Field label="Prop firm">
              <input className="field" value={e.firm} onChange={(ev) => set("firm", ev.target.value)} placeholder="The5ers" autoComplete="off" />
            </Field>
            {firms.length > 0 && (
              <div className="-mt-1 flex flex-wrap gap-1.5">
                {firms.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => set("firm", f)}
                    className={cx(
                      "h-8 rounded-full border px-3 text-xs font-medium transition duration-200 active:scale-95",
                      f === e.firm ? "border-white bg-white text-black" : "border-white/10 bg-white/5 text-white/65 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}

            {Object.keys(prices).length > 0 && (
              <Field as="div" label="Price list" hint="Tap to fill size and price">
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(prices).map(([size, price]) => {
                    const on = Number(e.size) === Number(size) && cost === price;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setE((prev) => ({ ...prev, size: Number(size), cost: price }))}
                        className={cx(
                          "h-9 rounded-full border px-3.5 text-sm font-medium transition duration-200 active:scale-95",
                          on ? "border-white bg-white text-black" : "border-white/10 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white"
                        )}
                      >
                        {sizeLabel(size)} · ${price}
                      </button>
                    );
                  })}
                </div>
              </Field>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Field label="Account size (USD)">
                <input className="field tabular-nums" type="number" inputMode="decimal" min="0" step="any" value={e.size} onChange={(ev) => set("size", ev.target.value)} />
              </Field>
              <Field label="Price paid (USD)">
                <input className="field tabular-nums" type="number" inputMode="decimal" min="0" step="any" value={e.cost} onChange={(ev) => set("cost", ev.target.value)} />
              </Field>
            </div>

            <Field as="div" label="Paid with">
              <Segmented label="Paid with" value={e.funding} onChange={(v) => set("funding", v)} options={FUNDING} />
            </Field>
            <div className="rounded-2xl border border-white/8 bg-white/4 px-3.5 py-3 text-sm leading-relaxed text-white/65">
              Profit balance available: <b className="text-white">{money(profitAvailable)}</b>. This account takes{" "}
              <b className="text-white">{money(fromProfit)}</b> from profits and <b className="text-own">{money(fromOwn)}</b> from your own money.
            </div>

            <Field as="div" label="Status">
              <Segmented label="Status" value={e.status} onChange={(v) => set("status", v)} options={ACCOUNT_STATUSES} />
            </Field>
          </>
        ) : (
          <>
            <Field label="Account that paid out">
              <select className="field" value={e.accountId} onChange={(ev) => set("accountId", ev.target.value)}>
                <option value="">Select an account</option>
                {prop.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} ({a.status})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Payout amount (USD)">
              <input className="field text-lg font-semibold tabular-nums" type="number" inputMode="decimal" min="0" step="any" value={e.amount} onChange={(ev) => set("amount", ev.target.value)} placeholder="0.00" />
            </Field>
          </>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={isPurchase ? "Date bought" : "Date"} hint="Optional">
            <input className="field" type="date" value={e.date} onChange={(ev) => set("date", ev.target.value)} />
          </Field>
          <Field label="Note" hint="Optional">
            <input className="field" value={e.note} onChange={(ev) => set("note", ev.target.value)} placeholder={isPurchase ? "Bought with the 10K payout" : "First payout"} />
          </Field>
        </div>
      </form>
    </Sheet>
  );
}
