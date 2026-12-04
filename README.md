# 📓💹 Trade Journal

A fast, private trade journal for forex, crypto, metals and indices, with a prop firm tracker built in.
It runs in your browser, works on phone and desktop, and keeps your data on your own device.

## ✨ Features

- 📝 **Log trades fast** – symbol, direction, outcome, P&L, risk:reward, price levels, checklist, tags, rating and notes. Big touch-friendly controls on phones.
- 🪙 **Any market** – forex, crypto, metals, indices or anything else. Type any ticker; new symbols are remembered and suggested next time.
- 📷 **Screenshots that stay** – paste, drop or pick images. They are compressed and stored on your device, with a full-screen viewer.
- 🏠 **Dashboard** – today, this week, last 30 days, equity curve, prop firm summary and notes drawn from your own data.
- 📅 **Calendar** – month view with daily P&L, and a year heat map.
- 🔎 **Trades list** – search by symbol, title, tag or note; filter by outcome, market and account.
- 📊 **Stats** – win rate, profit factor, expectancy, average R, streaks, drawdown, and breakdowns by symbol, weekday, market, direction, checklist and tag.
- 💼 **Prop firm tracker** – account purchases, payouts and breaches. Each purchase is paid from your payout balance first and the rest from your own money, so you always know what came out of pocket and your net profit.
- 💾 **Backup** – export everything (screenshots included) to one file and import it on another device or browser.

## 🚀 Run it

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**.

**On your phone:** while `npm run dev` is running, the terminal also prints a `Network:` address (for example `http://192.168.1.20:5173`). Open that address on a phone connected to the same Wi-Fi.

> Data is stored per browser and per device. To move your journal between your computer and your phone, use **Settings → Export backup** on one and **Import backup** on the other.

Other commands (inside `frontend/`):

| Command | What it does |
|---|---|
| `npm run build` | Production build into `dist/` |
| `npm test` | Unit tests for the money math, stats and data upgrades |
| `npm run lint` | Lint the code |

## 🧱 How the code is organised

```
frontend/src
├── App.jsx              App root: providers, global sheets, keyboard shortcut
├── state/               Journal store (reducer + persistence) and UI context
├── lib/                 Pure logic, no React
│   ├── storage.js       Load / save, upgrades of older data, backup
│   ├── images.js        Screenshot storage (IndexedDB)
│   ├── stats.js         Trade analytics
│   ├── propfirm.js      Prop firm ledger math
│   ├── symbols.js       Markets and symbol suggestions
│   └── dates.js, format.js, ids.js
├── components/
│   ├── ui/              Buttons, cards, sheets, form controls
│   ├── charts/          P&L bars, equity curve, split bar
│   ├── layout/          App shell and navigation
│   ├── trades/          Trade form, viewer, row, screenshots
│   └── prop/            Account / payout form
├── pages/               Dashboard, Calendar, Trades, Stats, PropFirms, Settings
└── styles/index.css     Design tokens and glass surfaces (Tailwind CSS v4)
```

The `backend/` folder holds an earlier FastAPI prototype. The app does not use it; everything is stored in the browser.
