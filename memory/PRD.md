# Tiffin Tycoon — Rewards Store Prototype

## Original Problem Statement
Frontend-only React web app prototype of an in-game rewards store, alongside a studio-side console that configures it in real-time. Single shared Economy Context; Player mode (mobile view) + Studio mode (console view); Reward Track, affordability-based sorting; skin selector (PlaySuper, Carrom Club, Sugar Rush, Neo-Tiffin); checkout flow; **Explain Mode** for reviewer annotations.

## Product Requirements
- **State**: single `useReducer` in `context/EconomyContext.jsx`. No backend, no APIs.
- **Two surfaces**: Player mode (mobile store) vs. Studio mode (economy console) reading from the same reducer, so slider drags in one instantly re-render the other.
- **Reward Track** teaches the rarity ladder by plotting the player's balance against Common → Rare → Epic → Legendary. Affordability shelves ("Free with coins" / "Top up with cash" / "Keep playing to unlock") sort products by what the balance can actually reach, not by category.
- **Economy levers** the studio can drag: rarity coin prices (clamped, ladder stays monotonic), conversion rate, coins/level, coin expiry, **cashback rate (coins per ₹100 cash)**, min-redemption floor, transaction sink %.
- **Guardrails**: IAP cannibalisation shown gross vs net (cashback offsets it), coin sink %, avg rarity price, ladder integrity.
- **Skins**: PlaySuper (light, Poppins, rounded — DEFAULT), Neo-Tiffin (cyberpunk stress-test), Carrom Club, Sugar Rush. Same layout, same copy, only design tokens swap.
- **Explain Mode**: toggle in top bar; when on, purple dots appear next to key UI. Desktop = anchored hover card, Touch/narrow = full-width bottom sheet with backdrop. Cards rendered via React Portal into `document.body` so they never clip inside the phone frame.

## Current status (2026-02-15)

### ✅ Complete & verified
- Player store, Reward Track, affordability shelves, checkout sheet, discovery/first-run moment
- Endowed progress + cashback + status tiers + min-redemption threshold in reducer
- **Cashback UI everywhere**: slider in Studio, "Earns you back" line in checkout, IAP guardrail split into gross vs net
- PlaySuper light shell (top bar, phone frame, phone bezel, game strip, Studio Console)
- Cyberpunk (Neo-Tiffin) as alternate skin, Carrom Club + Sugar Rush swatches
- **Explain Mode**: 16 annotations, dots wired into Store, RewardTrack, RewardCard + Studio Console (skin-switcher, rarity-sliders, conversion-rate, cashback-rate, coin-sink, iap-guardrail). Portal + hover card on desktop, bottom sheet on mobile.
- Explain toggle visible on mobile (only the caption text hides at ≤900px)

### 🟠 Known partial / defects
- `useEffect` missing-dep warning in `RewardSheet.jsx:31` (lint only, no runtime impact)
- `RewardSheet.jsx:298` still contains the string "Neo-Mumbai node" from an earlier cyberpunk pass — feels off under the PlaySuper skin, minor copy issue.
- Cashback line is hidden for free-with-coins rewards (correct behaviour — no cash paid means no cashback — but reviewers who only open free items won't see the mechanic surface. Consider showing "Trial-funded — no cashback" line for parity.)

### 🔴 Not started
- Nothing outstanding from user backlog. Live PlaySuper API integration was explicitly cancelled.

## Architecture
```
/app/frontend/src/
├── context/EconomyContext.jsx     single source of truth (useReducer)
├── data/
│   ├── catalogue.js               reward definitions + status tiers
│   └── explain.js                 16 WHAT/WHY/VALUE annotations
├── components/
│   ├── TiffinTycoon.jsx           shell, mode switch, explain toggle
│   ├── PhoneFrame.jsx / GameStrip.jsx
│   ├── Store.jsx                  player-side mobile view
│   ├── StudioConsole.jsx          desktop dashboard
│   ├── RewardTrack.jsx / RewardCard.jsx / RewardSheet.jsx
│   ├── ExplainDot.jsx             portal-driven annotation dot + card/sheet
│   ├── DiscoveryCard.jsx / PlayerNotes.jsx
│   └── ui/                        shadcn primitives (Slider used)
├── App.js
└── index.css                      ~3300 lines, [data-skin] overrides
```

## Test credentials
N/A — no auth, no backend.

## Backlog (P1/P2, not requested)
- P2: Fix the useEffect lint warning in RewardSheet
- P2: Copy pass on the "Neo-Mumbai node" line for PlaySuper skin
- P2: Show a trial-funded parity line in checkout for free rewards
- P2: Cyberpunk skin (Neo-Tiffin) does not have its own Studio Console override — currently reads as generic dark, which is intentional but could be intensified.
