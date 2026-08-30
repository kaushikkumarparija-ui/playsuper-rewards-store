# Tiffin Tycoon — Rewards Store Prototype

## Original Problem Statement
Frontend-only React prototype of an in-game rewards store + a studio-side console configuring it in real-time. Single shared Economy Context. Player mode (mobile view) vs. Studio mode (console). Reward Track, affordability-based sorting, four skins (PlaySuper default, Carrom Club, Sugar Rush, Neo-Tiffin cyberpunk stress-test). Checkout flow. **Explain Mode** for reviewer annotations. **Multi-game wallet** — one coin, three games in one studio's portfolio.

## Current status (2026-02-15)

### ✅ Complete & verified this session
- **Explain Mode** — 18 annotations, portal-rendered hover cards on desktop, bottom-sheet on mobile, dots wired across Store, RewardTrack, RewardCard, StudioConsole and GameStrip (serve-button).
- **PlaySuper Studio Console light theme** — white panels, purple sliders, outlined status pills, Poppins throughout, semantic colours preserved.
- **Cashback mechanic** — reducer, Studio slider (`Cashback rate`), checkout "Earns you back" line, IAP guardrail split into gross vs net with hint copy.
- **Multi-game wallet** — see below.

### ✅ Cashback / purchase-earn (final form, this session)
- `REDEEM` split into debit-only + `APPLY_CASHBACK` so the pill ticks DOWN for the debit and visibly UP 450 ms later for cashback — makes the mechanic felt, not described.
- Checkout preview: "Earns you back +N 🪙" beneath cash due.
- Confirmation pill: "+N coins earned back → <Game> wallet" with pop-in animation, coin-gold under cyberpunk, amber under PlaySuper.
- Cashback credits to the ACTIVE game's balance (recorded on the redemption as `cashbackGame`).
- Studio slider: "Cashback rate" range 0–60 step 5, formatted "N coins per ₹100", explain dot `cashback-rate`.
- IAP guardrail shows **gross / net** dual value with 1-decimal precision; on green flip the value re-words to `net +X.X%` and the hint reads "Store is driving IAP". Offset factor 0.15 so the red→amber→green transition sits in the middle of the slider range (~rate=30–40 at default rarity prices).


- `state.balances = { tiffintycoon, carromclub, sugarrush }` replaces single-scalar balance; `state.balance` still exposed as derived sum so existing callsites work.
- `emissionByGame = { tiffintycoon:50, carromclub:35, sugarrush:60 }` — Studio slider edits emission for the active game only.
- **Game switcher pills** in `GameStrip.jsx` — three tabs, switches skin + active earning game in one interaction. Emission credited only to active game.
- **Coin pill opens `WalletBreakdownSheet`** — combined total, per-game rows (badge, coins, share bar, share %), Total row, foot copy. Explain dot `multi-game-wallet` wired on the pill.
- **`splitSpend()` helper** in EconomyContext — largest-remainder rounding, sums exactly to amount, no game goes negative. Persisted in redemption record as `paymentSplit`.
- **Checkout confirmation** shows: "Paid with N coins — X Tiffin Tycoon, Y Carrom Club, Z Sugar Rush" via `sheet-split` element.
- **Cashback credits back to the active game only**.
- **Reward track sub-line** "Combined across 3 games".
- Studio Console skin selector and Game switcher share state (both dispatch through `SET_ACTIVE_GAME`/`SET_GAME_SKIN`).

### 🟠 Known partial / defects
- **Shell inconsistency on non-PlaySuper skins** — `carromclub`/`sugarrush` only override phone-side classes. When active, the top bar and PlayerNotes column fall back to base cyberpunk styling. Previously only hit via Studio skin selector; now also hit via the new player-side game switcher. Fix: add `[data-skin="carromclub"] .tt-topbar/.tt-notes/.tt-root` and same for sugarrush.
- **`RewardSheet.jsx:298`** — copy still says "Encrypted · Neo-Mumbai node" during processing step. Off-brand under PlaySuper. Backlog.
- **`RewardSheet.jsx:31`** — `useEffect` missing-dep warning on `reward`. Lint only, no runtime impact.
- **Cashback line hidden for free-with-coins rewards** — technically correct (no cash → no cashback), but reviewers who only open free items miss the mechanic surface. Consider a parity line: "Trial-funded — no cashback".

### 🔴 Not started
- Live PlaySuper API (explicitly cancelled).

## Architecture
```
/app/frontend/src/
├── context/EconomyContext.jsx     reducer + GAMES + splitSpend + helpers
├── data/
│   ├── catalogue.js               reward definitions + status tiers
│   └── explain.js                 18 WHAT/WHY/VALUE annotations
├── components/
│   ├── TiffinTycoon.jsx           shell, mode switch, explain toggle
│   ├── PhoneFrame.jsx
│   ├── GameStrip.jsx              game switcher tabs + serve + serve-btn dot
│   ├── Store.jsx                  player-side mobile view + WalletBreakdownSheet
│   ├── StudioConsole.jsx          desktop dashboard, cashback slider, gross/net IAP
│   ├── RewardTrack.jsx / RewardCard.jsx / RewardSheet.jsx
│   ├── ExplainDot.jsx             portal-driven annotation dot + card/sheet
│   ├── DiscoveryCard.jsx / PlayerNotes.jsx / GoalBar.jsx / CountingNumber.jsx
│   └── ui/                        shadcn primitives (Slider used)
├── App.js
└── index.css                      ~3700 lines, [data-skin] overrides
```

## Test credentials
N/A — no auth, no backend.

## Backlog (P1/P2, not requested)
- P1: Full shell skins for Carrom Club and Sugar Rush (top bar, notes column, page background)
- P2: Fix "Neo-Mumbai node" processing copy for PlaySuper
- P2: Fix useEffect lint warning in RewardSheet
- P2: Cyberpunk (Neo-Tiffin) Studio Console — no dedicated override block
- P2: Add "Trial-funded — no cashback" parity line in checkout for free rewards
