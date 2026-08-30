# Tiffin Tycoon — Rewards Store Prototype

Frontend-only React prototype of an in-game rewards store + a live studio-side console configuring it in real-time. Simulates PlaySuper-style multi-game wallet, cashback/purchase-earn, prescriptive guardrails, and four skinnable identities (PlaySuper light default, Neo-Tiffin cyberpunk, Carrom Club, Sugar Rush).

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

Private prototype. No licence granted.
