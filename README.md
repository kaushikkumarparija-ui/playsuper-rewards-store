# Tiffin Tycoon — In-Game Rewards Store Prototype

**A working prototype of an in-game rewards store, plus a live studio console for tuning its economy.** Players earn coins across several games and spend them on real-world rewards. Meanwhile a game studio adjusts prices, cashback and caps on a dashboard, and sees in real time whether those settings help or hurt in-app purchase revenue.

It's built around a PlaySuper-style rewards model: a multi-game wallet, purchase cashback and real-world rewards.

---

## Highlights

**Player side (mobile view)**
- **Reward track:** milestones by rarity, with your balance marked on it and a sticky goal bar.
- **Smart shelves:** rewards sorted into *Free with coins*, *Top up with cash* and *Keep playing to unlock*.
- **Multi-game wallet:** separate balances for three games, shown as one combined total. At checkout the cost is split proportionally across games using a largest-remainder split, and the confirmation shows exactly which wallets paid.
- **Cashback on purchase:** checkout previews "Earns you back +N coins". The coin balance visibly ticks down on payment, then back up when the cashback lands.
- **Daily earn cap** with a meter and a friendly notice when you reach it.

**Studio side (desktop console)**
- **Live sliders** for reward prices by rarity, coin conversion rate, cashback rate and the daily cap. Every change shows up immediately in the player's phone beside it.
- **Prescriptive guardrails:** each health check (net IAP impact, average reward value, coin sink and price ladder order) doesn't just turn red. It names the exact change that fixes it, for example *"−1.5% net · raise cashback to 30 coins per ₹100 to reach neutral"*.

**Presentation**
- **Explain Mode:** 18 annotations explaining the *what*, *why* and *business value* of each element. On desktop they appear as hover cards; on mobile, as bottom sheets.
- **Four complete skins:** PlaySuper (light), Carrom Club, Sugar Rush and Neo-Tiffin (cyberpunk). Each restyles the whole shell, and every skin was checked for WCAG text contrast.
- **Fully responsive**, including touch-friendly bottom sheets and a console that works on mobile.

## Tech stack

React 19 · Tailwind CSS · Framer Motion · shadcn/ui · `useReducer`-based state (one economy context) · runs as a static site with no backend

---

## Run locally

**Requirements**

- Node.js **≥ 18** (React 19 requires Node 18+; Node 20 LTS recommended)
- Yarn (project uses yarn — do not swap to npm, it will invalidate the lockfile)

**Install and start**

```bash
cd frontend
yarn install
yarn start          # http://localhost:3000
```

**Build**

```bash
cd frontend
yarn build          # emits static assets to frontend/build/
```

`yarn build` produces a static bundle in `frontend/build/`. You can serve that with `npx serve build`, drop it on Vercel/Netlify/Cloudflare Pages/S3 as-is, or open the files directly. No server component is required at runtime.

---

## Is a backend needed?  **No.**

- Nothing in `frontend/src/**` reads `REACT_APP_BACKEND_URL` or makes any network call. `grep -r "REACT_APP_BACKEND_URL\|fetch\|axios" frontend/src` returns nothing.
- All state lives in a single React `useReducer` inside `frontend/src/context/EconomyContext.jsx`. The reward catalogue is hardcoded in `frontend/src/data/catalogue.js`. There are no APIs, no database, no auth.
- `backend/server.py` exists as scaffold left over from the Emergent template. It exposes a `/api` FastAPI router but the frontend never contacts it. Ignore it. You can delete `/backend` entirely with no effect on the app.
- `frontend/.env` contains `REACT_APP_BACKEND_URL` for the Emergent preview environment. It is inert. You can leave the file as-is, or delete it — the app doesn't read the value.

**In short: this deploys as a static site anywhere.**

---

## Emergent-specific configuration to strip when moving local

Nothing blocking, but for cleanliness:

- `frontend/.env` — inert `REACT_APP_BACKEND_URL`. Safe to delete.
- `backend/` — the FastAPI service is unused. Safe to delete.
- Supervisor config under `/etc/supervisor/` — Emergent-managed process manager. Not part of the repo; ignore.
- `craco.config.js` — kept as-is. Emergent template convention; still works locally.

There are **no** hidden Emergent runtime dependencies (no proxied APIs, no cloud object storage, no auth service). The entire prototype runs from static files.

---

## Project structure

```
frontend/
├── src/
│   ├── context/
│   │   └── EconomyContext.jsx     single source of truth (useReducer)
│   ├── data/
│   │   ├── catalogue.js           reward definitions + status tiers
│   │   └── explain.js             18 WHAT/WHY/VALUE annotations for Explain Mode
│   ├── components/
│   │   ├── TiffinTycoon.jsx       app shell, Player/Studio mode switch, Explain toggle
│   │   ├── PhoneFrame.jsx         Game / Store tab bar and view routing
│   │   ├── GameStrip.jsx          game switcher, Serve button, daily earn meter, toasts
│   │   ├── Store.jsx              player-side mobile view + WalletBreakdownSheet
│   │   ├── StudioConsole.jsx      desktop dashboard, sliders, prescriptive guardrails
│   │   ├── RewardTrack.jsx        rarity milestones and balance marker
│   │   ├── RewardCard.jsx         individual product card
│   │   ├── RewardSheet.jsx        checkout flow with cashback + split-payment lines
│   │   ├── ExplainDot.jsx         portal-rendered annotation dots
│   │   ├── SkinIcons.jsx          inline SVG icons (tabs, games, product glyphs)
│   │   ├── DiscoveryCard.jsx      first-run replay
│   │   ├── PlayerNotes.jsx        marketing column beside the phone
│   │   └── GoalBar.jsx / CountingNumber.jsx
│   ├── App.js / index.js / index.css (~4400 lines)
│   └── components/ui/             shadcn primitives (Slider is the only one used)
├── package.json                   React 19, framer-motion, tailwind, shadcn, lucide-react
├── craco.config.js
├── tailwind.config.js
└── .env                           (inert — safe to delete)
backend/                           (unused — safe to delete)
memory/PRD.md                      full running spec and completion log
```

---

## Key concepts

- **Skins**: PlaySuper (default light), Neo-Tiffin (cyberpunk stress-test), Carrom Club (cream/walnut), Sugar Rush (bubblegum). Each is a set of CSS custom properties gated by `[data-skin="..."]`. Same layout, same components, same copy — only tokens change.
- **Multi-game wallet**: `state.balances = { tiffintycoon, carromclub, sugarrush }`. The coin pill shows the combined total; checkout debits proportionally across games via a largest-remainder split (`splitSpend` in `EconomyContext.jsx`). Cashback credits back to the *active* game only.
- **Cashback / purchase-earn**: `REDEEM` splits into debit-first (`REDEEM`) then credit-after (`APPLY_CASHBACK`, dispatched ~450 ms after Pay). The pill ticks DOWN then visibly UP. The console's IAP guardrail shows both gross and net; the "store is driving IAP" wording flips in on green.
- **Daily earn cap**: `state.dailyEarnCap` (default 600) clamps `SERVE_ORDER`. Meter is in the game strip. Studio slider is in Monetary policy.
- **Explain Mode**: toggle in the top bar. When on, 18 purple dots appear across the surfaces; hover-cards on desktop, bottom-sheets on touch, all portal-rendered so they never clip inside the phone frame.

---

## Testing

No automated test suite. Component behaviour has been verified with the Playwright-driven testing agent through iterations 1–3 (`test_reports/iteration_*.json`).

---

## Licence

All rights reserved. Shared publicly as a portfolio piece; no licence to reuse is granted.
