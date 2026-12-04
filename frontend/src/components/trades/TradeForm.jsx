import { ImagePlus, Plus, Star, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { deleteShots, saveShot } from "../../lib/images.js";
import { isLive } from "../../lib/propfirm.js";
import { byTimeDesc, plannedRR } from "../../lib/stats.js";
import { SIDES, normalizeTrade } from "../../lib/storage.js";
import { MARKETS, guessMarket, normalizeSymbol, symbolsFor } from "../../lib/symbols.js";
import { useJournal } from "../../state/store.jsx";
import { useUI } from "../../state/ui-context.js";
import { Sheet } from "../ui/Sheet.jsx";
import { Button, Field, Segmented, cx } from "../ui/core.jsx";
import { ShotThumb } from "./Screenshots.jsx";

const STATUS_OPTIONS = [
  { value: "Win", label: "Win", tone: "pos" },
  { value: "Loss", label: "Loss", tone: "neg" },
  { value: "BE", label: "Break-even" },
];

const Chip = ({ active, children, ...rest }) => (
  <button
    type="button"
    className={cx(
      "h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition duration-200 active:scale-95",
      active ? "border-white bg-white text-black" : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
    )}
    {...rest}
  >
    {children}
  </button>
);

const Group = ({ title, children }) => (
  <fieldset className="min-w-0 space-y-3">
    <legend className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-white/35 uppercase">{title}</legend>
    {children}
  </fieldset>
);

/** Market chips + free-text symbol with one-tap suggestions. */
function SymbolPicker({ market, symbol, onMarket, onSymbol, onBlurSymbol, recent, customSymbols }) {
  const typed = normalizeSymbol(symbol);
  const suggestions = useMemo(() => {
    const pool = [...new Set([...recent.filter((r) => r.market === market).map((r) => r.symbol), ...symbolsFor(market, customSymbols)])];
    const hits = typed ? pool.filter((s) => s.includes(typed) && s !== typed) : pool;
    return hits.slice(0, 10);
  }, [market, typed, recent, customSymbols]);

  return (
    <div className="space-y-3">
      <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0" role="radiogroup" aria-label="Market">
        {MARKETS.map((m) => (
          <Chip key={m.id} active={m.id === market} role="radio" aria-checked={m.id === market} onClick={() => onMarket(m.id)}>
            {m.label}
          </Chip>
        ))}
      </div>
      <Field label="Symbol" hint="Type any ticker">
        <input
          className="field font-semibold tracking-wide uppercase placeholder:font-normal placeholder:tracking-normal placeholder:normal-case"
          value={symbol}
          onChange={(e) => onSymbol(e.target.value)}
          onBlur={onBlurSymbol}
          placeholder={market === "crypto" ? "e.g. BTCUSDT" : market === "forex" ? "e.g. EURUSD" : "Symbol"}
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="next"
        />
      </Field>
      {suggestions.length > 0 && (
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSymbol(s)}
              className="animate-fade-in h-8 shrink-0 rounded-full border border-white/8 bg-white/4 px-3 text-xs font-medium text-white/65 transition duration-150 hover:bg-white/10 hover:text-white active:scale-95"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TagInput({ tags, onChange, suggestions }) {
  const [text, setText] = useState("");
  const add = (raw) => {
    const tag = raw.trim().replace(/^#/, "");
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setText("");
  };
  const open = suggestions.filter((s) => !tags.includes(s) && (!text || s.toLowerCase().includes(text.toLowerCase()))).slice(0, 6);
  return (
    <div>
      <div className="field flex min-h-11 flex-wrap items-center gap-1.5 py-1.5 focus-within:border-white/50 focus-within:bg-white/8">
        {tags.map((tag) => (
          <span key={tag} className="animate-zoom-in inline-flex items-center gap-1 rounded-full bg-white/10 py-0.5 pr-1 pl-2.5 text-sm">
            #{tag}
            <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => onChange(tags.filter((t) => t !== tag))} className="rounded-full p-0.5 text-white/50 hover:bg-white/15 hover:text-white">
              <X size={13} />
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value.slice(0, -1)) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(text);
            } else if (e.key === "Backspace" && !text && tags.length) onChange(tags.slice(0, -1));
          }}
          onBlur={() => text && add(text)}
          placeholder={tags.length ? "" : "Type a tag, press Enter"}
          aria-label="Add tag"
          enterKeyHint="done"
          className="min-w-24 flex-1 bg-transparent py-1 text-base outline-none placeholder:text-white/30 md:text-[15px]"
        />
      </div>
      {open.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {open.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="rounded-full border border-white/8 bg-white/4 px-2.5 py-1 text-xs text-white/60 hover:bg-white/10 hover:text-white">
              #{s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Add / edit a trade. `draft` is { trade, isNew }. */
export function TradeForm({ draft, onClose }) {
  const { state, dispatch, prop } = useJournal();
  const { confirm, toast } = useUI();
  const formId = useId();
  const fileRef = useRef(null);

  const [t, setT] = useState(draft.trade);
  const [amount, setAmount] = useState(draft.trade.pnl ? String(Math.abs(draft.trade.pnl)) : "");
  const [negative, setNegative] = useState(draft.isNew ? draft.trade.status === "Loss" : draft.trade.pnl < 0);
  const [marketPicked, setMarketPicked] = useState(!draft.isNew || !!draft.trade.symbol);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(0);
  const [dirty, setDirty] = useState(false);
  const added = useRef([]); // screenshots stored during this edit
  const removed = useRef([]); // screenshots to delete once saved

  const set = (key, value) => {
    setDirty(true);
    setT((prev) => ({ ...prev, [key]: value }));
  };

  const recent = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const tr of [...state.trades].sort(byTimeDesc)) {
      if (!tr.symbol || seen.has(tr.symbol)) continue;
      seen.add(tr.symbol);
      out.push({ symbol: tr.symbol, market: tr.market });
    }
    return out;
  }, [state.trades]);

  const knownTags = useMemo(() => {
    const counts = {};
    for (const tr of state.trades) for (const tag of tr.tags) counts[tag] = (counts[tag] || 0) + 1;
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  }, [state.trades]);

  const checklists = [...new Set([...state.settings.checklists, t.checklist].filter(Boolean))];
  const accounts = [...prop.accounts].sort((a, b) => Number(isLive(b)) - Number(isLive(a)));
  const planned = plannedRR(t.entry, t.stop, t.target);

  const addFiles = async (files) => {
    const images = [...files].filter((f) => f.type.startsWith("image/"));
    if (!images.length) return;
    setBusy((n) => n + images.length);
    for (const file of images) {
      try {
        const shot = await saveShot(file);
        added.current.push(shot.id);
        setDirty(true);
        setT((prev) => ({ ...prev, screenshots: [...prev.screenshots, shot] }));
      } catch {
        toast("Could not store that image");
      }
      setBusy((n) => n - 1);
    }
  };

  // Paste screenshots from anywhere while the form is open.
  const addFilesRef = useRef(addFiles);
  addFilesRef.current = addFiles;
  useEffect(() => {
    const onPaste = (e) => {
      const files = [...(e.clipboardData?.items ?? [])].filter((i) => i.kind === "file").map((i) => i.getAsFile());
      if (files.some((f) => f?.type.startsWith("image/"))) {
        e.preventDefault();
        addFilesRef.current(files.filter(Boolean));
      }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, []);

  const removeShot = (shot) => {
    removed.current.push(shot.id);
    set("screenshots", t.screenshots.filter((s) => s.id !== shot.id));
  };

  const close = async () => {
    if (dirty && !(await confirm({ title: "Discard changes?", message: "What you entered for this trade will be lost.", confirmLabel: "Discard", danger: true }))) return;
    deleteShots(added.current);
    onClose();
  };

  const canSave = normalizeSymbol(t.symbol) && !busy;

  const save = (e) => {
    e.preventDefault();
    if (!canSave) return;
    const abs = Math.abs(parseFloat(amount)) || 0;
    const trade = normalizeTrade({ ...t, dateKey: undefined, pnl: negative ? -abs : abs });
    dispatch({ type: "trade/save", trade });
    deleteShots(removed.current);
    toast(draft.isNew ? "Trade saved" : "Trade updated");
    onClose(trade);
  };

  return (
    <Sheet
      open
      onClose={close}
      title={draft.isNew ? "Log trade" : "Edit trade"}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={formId} disabled={!canSave} className="min-w-28">
            {busy ? "Saving image…" : "Save trade"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={save} className="space-y-6">
        <Group title="Instrument">
          <SymbolPicker
            market={t.market}
            symbol={t.symbol}
            recent={recent}
            customSymbols={state.settings.customSymbols}
            onMarket={(m) => {
              setMarketPicked(true);
              set("market", m);
            }}
            onSymbol={(s) => {
              const guess = guessMarket(s);
              setDirty(true);
              setT((prev) => ({ ...prev, symbol: s.toUpperCase(), market: !marketPicked && guess !== "other" ? guess : prev.market }));
            }}
            onBlurSymbol={() => set("symbol", normalizeSymbol(t.symbol))}
          />
        </Group>

        <Group title="Result">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field as="div" label="Direction">
              <Segmented label="Direction" value={t.side} onChange={(v) => set("side", v)} options={SIDES} />
            </Field>
            <Field as="div" label="Outcome">
              <Segmented
                label="Outcome"
                value={t.status}
                options={STATUS_OPTIONS}
                onChange={(v) => {
                  set("status", v);
                  if (v !== "BE") setNegative(v === "Loss");
                }}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="P&L (USD)" hint="Tap ± to flip">
              <div className="relative">
                <button
                  type="button"
                  aria-label={negative ? "Loss. Switch to profit" : "Profit. Switch to loss"}
                  onClick={() => {
                    setDirty(true);
                    setNegative((n) => !n);
                  }}
                  className={cx(
                    "absolute top-1/2 left-1.5 flex h-8 min-w-10 -translate-y-1/2 items-center justify-center rounded-[10px] px-1.5 text-sm font-semibold transition duration-200 active:scale-90",
                    negative ? "bg-neg/15 text-neg" : "bg-pos/15 text-pos"
                  )}
                >
                  {negative ? "−$" : "+$"}
                </button>
                <input
                  className="field pl-14 font-semibold tabular-nums"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={amount}
                  onChange={(e) => {
                    setDirty(true);
                    setAmount(e.target.value);
                  }}
                  placeholder="0.00"
                />
              </div>
            </Field>
            <Field label="Risk : reward" hint={planned ? undefined : "2 means 1:2"}>
              <div className="relative">
                <input className="field tabular-nums" inputMode="decimal" value={t.rr} onChange={(e) => set("rr", e.target.value)} placeholder="2" />
                {planned != null && String(planned) !== t.rr && (
                  <button type="button" onClick={() => set("rr", String(planned))} className="animate-fade-in absolute top-1/2 right-1.5 h-8 -translate-y-1/2 rounded-[10px] bg-white/10 px-2.5 text-xs font-medium hover:bg-white/15">
                    Use {planned}
                  </button>
                )}
              </div>
            </Field>
          </div>
        </Group>

        <Group title="When & where">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Date & time">
              <input className="field" type="datetime-local" required value={t.openTime} onChange={(e) => set("openTime", e.target.value)} />
            </Field>
            <Field label="Account" hint="Optional">
              <select className="field" value={t.accountId} onChange={(e) => set("accountId", e.target.value)}>
                <option value="">No account</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} ({a.status})
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <details className="group rounded-2xl border border-white/8 bg-white/3 px-3.5 open:pb-3.5">
            <summary className="flex h-11 list-none items-center justify-between text-sm text-white/65 [&::-webkit-details-marker]:hidden">
              Price levels & size
              <Plus size={16} className="transition-transform duration-300 group-open:rotate-45" />
            </summary>
            <div className="animate-rise-in grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["entry", "Entry"],
                ["stop", "Stop loss"],
                ["target", "Take profit"],
                ["size", "Size / lots"],
              ].map(([key, label]) => (
                <Field key={key} label={label}>
                  <input className="field tabular-nums" inputMode="decimal" value={t[key]} onChange={(e) => set(key, e.target.value)} />
                </Field>
              ))}
            </div>
          </details>
        </Group>

        <Group title="Screenshots">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            className={cx("grid grid-cols-2 gap-2 rounded-2xl sm:grid-cols-3", dragging && "outline-2 outline-offset-4 outline-white/50 outline-dashed")}
          >
            {t.screenshots.map((s) => (
              <ShotThumb key={s.id} shot={s} className="animate-zoom-in">
                <button
                  type="button"
                  aria-label={`Remove ${s.name}`}
                  onClick={() => removeShot(s)}
                  className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur hover:bg-black/85"
                >
                  <X size={16} />
                </button>
              </ShotThumb>
            ))}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex aspect-video flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/18 bg-white/3 text-sm text-white/60 transition duration-200 hover:border-white/35 hover:bg-white/6 hover:text-white active:scale-[0.98]"
            >
              <ImagePlus size={20} />
              {busy ? "Adding…" : "Add images"}
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))} />
          <p className="hidden text-xs text-white/35 md:block">Paste with Ctrl / ⌘ + V, or drop images here. They are stored on this device.</p>
        </Group>

        <Group title="Review">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Title" hint="Optional">
              <input className="field" value={t.title} onChange={(e) => set("title", e.target.value)} placeholder="London sweep into FVG" />
            </Field>
            <Field label="Checklist" hint="Optional">
              <select className="field" value={t.checklist} onChange={(e) => set("checklist", e.target.value)}>
                <option value="">None</option>
                {checklists.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field as="div" label="Tags">
            <TagInput tags={t.tags} onChange={(tags) => set("tags", tags)} suggestions={knownTags} />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field as="div" label="Confidence">
              <Segmented label="Confidence" value={t.confidence} onChange={(v) => set("confidence", v)} options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }))} />
            </Field>
            <Field as="div" label="Trade rating">
              <div className="flex h-12 items-center gap-1" role="radiogroup" aria-label="Trade rating">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={t.rating === i}
                    aria-label={`${i} star${i > 1 ? "s" : ""}`}
                    onClick={() => set("rating", t.rating === i ? 0 : i)}
                    className="flex size-10 items-center justify-center rounded-full transition duration-150 hover:bg-white/8 active:scale-90"
                  >
                    <Star
                      size={24}
                      className={cx(
                        "transition duration-300 ease-(--ease-spring)",
                        i <= t.rating ? "scale-110 fill-own text-own" : "scale-100 text-white/25"
                      )}
                      style={{ transitionDelay: i <= t.rating ? `${(i - 1) * 40}ms` : "0ms" }}
                    />
                  </button>
                ))}
              </div>
            </Field>
          </div>
          <Field label="Notes">
            <textarea className="field min-h-28 resize-y leading-relaxed" value={t.notes} onChange={(e) => set("notes", e.target.value)} placeholder="What did you see? What would you do differently?" />
          </Field>
        </Group>
      </form>
    </Sheet>
  );
}
