import { Download, Plus, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Card, Field, PageHeader } from "../components/ui/core.jsx";
import { plural } from "../lib/format.js";
import { allShots, clearShots } from "../lib/images.js";
import { seedPropData, sizeLabel } from "../lib/propfirm.js";
import { buildBackup, defaultSettings, normalizeState, restoreBackup } from "../lib/storage.js";
import { MARKETS, normalizeSymbol } from "../lib/symbols.js";
import { useJournal } from "../state/store.jsx";
import { useUI } from "../state/ui-context.js";

const Section = ({ title, description, children }) => (
  <Card>
    <h2 className="font-semibold tracking-tight">{title}</h2>
    {description && <p className="mt-1 mb-4 text-sm leading-relaxed text-white/50">{description}</p>}
    {children}
  </Card>
);

const Removable = ({ label, onRemove, children }) => (
  <span className="animate-zoom-in inline-flex h-9 items-center gap-1 rounded-full border border-white/10 bg-white/6 pr-1 pl-3.5 text-sm">
    {children}
    <button type="button" aria-label={`Remove ${label}`} onClick={onRemove} className="flex size-7 items-center justify-center rounded-full text-white/50 hover:bg-white/12 hover:text-white">
      <X size={14} />
    </button>
  </span>
);

export default function SettingsPage() {
  const { state, dispatch } = useJournal();
  const { confirm, toast } = useUI();
  const { settings } = state;
  const update = (patch) => dispatch({ type: "settings/update", patch });

  const [market, setMarket] = useState("crypto");
  const [symbol, setSymbol] = useState("");
  const [checklist, setChecklist] = useState("");
  const [shotCount, setShotCount] = useState(null);
  const importRef = useRef(null);

  useEffect(() => {
    allShots().then((list) => setShotCount(list.length)).catch(() => setShotCount(0));
  }, [state]);

  const addSymbol = (e) => {
    e.preventDefault();
    const s = normalizeSymbol(symbol);
    if (!s) return;
    const mine = settings.customSymbols[market] ?? [];
    if (!mine.includes(s)) update({ customSymbols: { ...settings.customSymbols, [market]: [s, ...mine] } });
    setSymbol("");
  };
  const removeSymbol = (m, s) => update({ customSymbols: { ...settings.customSymbols, [m]: settings.customSymbols[m].filter((x) => x !== s) } });

  const addChecklist = (e) => {
    e.preventDefault();
    const c = checklist.trim();
    if (c && !settings.checklists.includes(c)) update({ checklists: [...settings.checklists, c] });
    setChecklist("");
  };

  const priceRows = Object.entries(state.prop.priceList).flatMap(([firm, sizes]) => Object.entries(sizes).map(([size, price]) => ({ firm, size, price })));
  const removePrice = ({ firm, size }) => {
    const { [size]: _removed, ...rest } = state.prop.priceList[firm];
    const { [firm]: _firm, ...others } = state.prop.priceList;
    dispatch({ type: "prop/prices", priceList: Object.keys(rest).length ? { ...state.prop.priceList, [firm]: rest } : others });
  };

  const exportBackup = async () => {
    const backup = await buildBackup(state);
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `trade-journal-backup-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(url);
    toast("Backup downloaded");
  };

  const importBackup = async (file) => {
    if (!file) return;
    try {
      const backup = JSON.parse(await file.text());
      if (backup?.app !== "trade-journal") throw new Error("This file is not a Trade Journal backup.");
      const count = backup.state?.trades?.length ?? 0;
      const ok = await confirm({
        title: "Replace everything with this backup?",
        message: `The backup holds ${plural(count, "trade")} from ${new Date(backup.exportedAt).toLocaleDateString()}. Everything currently on this device will be replaced.`,
        confirmLabel: "Replace",
        danger: true,
      });
      if (!ok) return;
      dispatch({ type: "state/replace", state: await restoreBackup(backup) });
      toast("Backup restored");
    } catch (err) {
      await confirm({ title: "Could not import", message: err.message || "The file could not be read.", confirmLabel: "OK", cancelLabel: "Close" });
    }
  };

  const reset = async () => {
    const ok = await confirm({
      title: "Erase all data?",
      message: "All trades, screenshots, prop firm accounts and settings on this device will be deleted. Export a backup first if you might want them back.",
      confirmLabel: "Erase everything",
      danger: true,
    });
    if (!ok) return;
    await clearShots();
    dispatch({ type: "state/replace", state: normalizeState({ settings: defaultSettings(), trades: [], prop: { ...seedPropData(), entries: [] } }) });
    toast("All data erased");
  };

  return (
    <>
      <PageHeader title="Settings" />
      <div className="stagger grid grid-cols-1 items-start gap-3 lg:grid-cols-2 lg:gap-4">
        <Section title="Journal">
          <Field label="Journal name" className="mt-3">
            <input className="field" value={settings.name} onChange={(e) => update({ name: e.target.value })} placeholder="Trade Journal" />
          </Field>
        </Section>

        <Section title="Backup" description="Your journal is stored in this browser on this device only. Export a backup regularly, and import it to move to another device or browser.">
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={exportBackup}>
              <Download size={16} />
              Export backup
            </Button>
            <Button onClick={() => importRef.current?.click()}>
              <Upload size={16} />
              Import backup
            </Button>
            <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={(e) => (importBackup(e.target.files[0]), (e.target.value = ""))} />
          </div>
          <p className="mt-3 text-xs text-white/40">
            On this device: {plural(state.trades.length, "trade")}
            {shotCount != null && `, ${plural(shotCount, "screenshot")}`}, {plural(state.prop.entries.filter((e) => e.type === "purchase").length, "prop account")}.
          </p>
        </Section>

        <Section title="Symbols" description="Any symbol you type on a trade is remembered automatically. Add your watchlist here so it is one tap away.">
          <form onSubmit={addSymbol} className="grid grid-cols-[auto_1fr_auto] gap-2">
            <select className="field w-28" value={market} onChange={(e) => setMarket(e.target.value)} aria-label="Market">
              {MARKETS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <input className="field uppercase placeholder:normal-case" value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="e.g. PEPEUSDT" aria-label="Symbol" autoCapitalize="characters" autoCorrect="off" />
            <Button type="submit" aria-label="Add symbol" className="w-11 px-0">
              <Plus size={18} />
            </Button>
          </form>
          <div className="mt-4 space-y-3">
            {MARKETS.filter((m) => settings.customSymbols[m.id]?.length).map((m) => (
              <div key={m.id}>
                <div className="mb-1.5 text-xs font-medium text-white/45">{m.label}</div>
                <div className="flex flex-wrap gap-1.5">
                  {settings.customSymbols[m.id].map((s) => (
                    <Removable key={s} label={s} onRemove={() => removeSymbol(m.id, s)}>
                      {s}
                    </Removable>
                  ))}
                </div>
              </div>
            ))}
            {!Object.values(settings.customSymbols).some((list) => list.length) && <p className="text-sm text-white/40">No custom symbols yet. The built-in lists cover the majors.</p>}
          </div>
        </Section>

        <Section title="Checklists" description="The setups you can pick when logging a trade.">
          <form onSubmit={addChecklist} className="grid grid-cols-[1fr_auto] gap-2">
            <input className="field" value={checklist} onChange={(e) => setChecklist(e.target.value)} placeholder="e.g. H1 > m5 > m1" aria-label="New checklist" />
            <Button type="submit" aria-label="Add checklist" className="w-11 px-0">
              <Plus size={18} />
            </Button>
          </form>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {settings.checklists.map((c) => (
              <Removable key={c} label={c} onRemove={() => update({ checklists: settings.checklists.filter((x) => x !== c) })}>
                {c}
              </Removable>
            ))}
          </div>
        </Section>

        <Section title="Prop firm price list" description="Shortcuts shown when you add an account. Prices are remembered whenever you save an account.">
          <div className="flex flex-wrap gap-1.5">
            {priceRows.map((p) => (
              <Removable key={`${p.firm}-${p.size}`} label={`${p.firm} ${sizeLabel(p.size)}`} onRemove={() => removePrice(p)}>
                {p.firm} {sizeLabel(p.size)} · ${p.price}
              </Removable>
            ))}
            {!priceRows.length && <p className="text-sm text-white/40">No prices saved.</p>}
          </div>
        </Section>

        <Section title="Erase data" description="Start over with an empty journal on this device.">
          <Button variant="danger" onClick={reset}>
            Erase everything
          </Button>
        </Section>
      </div>
    </>
  );
}
