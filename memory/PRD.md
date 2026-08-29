# Tiffin Tycoon — Rewards Store Prototype

## Original problem statement
Frontend-only React clickable prototype of an in-game rewards store for a casual mobile cooking game (Tiffin Tycoon), plus the studio-side console that configures it. All state in React memory. Toggle between Player mode (mobile phone frame + explanatory notes) and Studio mode (mobile phone frame + dense desktop-style console). Both surfaces read from ONE shared economy model.

## Architecture
- **Frontend only.** No backend, no Mongo, no auth (spec forbids).
- Single React tree, `EconomyProvider` (`useReducer`) is the sole source of truth.
- Split screen: `<PhoneFrame>` (always visible) + `<PlayerNotes>` or `<StudioConsole>` depending on mode.

### Key files
- `src/context/EconomyContext.jsx` — reducer, `DISCOVERY_HERO_ID`, helpers (`isAffordable`, `levelsToUnlock`, `levelsToCoins`).
- `src/data/catalogue.js` — 14 rewards spanning common/rare (emerging free trials) → epic/legendary (Amazon, boAt, SanDisk, Starbucks, Uber, Swiggy, Echo Pop).
- `src/components/RewardTrack.jsx` — horizontal progression track (the store's spine). Milestones position proportionally, marker slides on balance change, crossings punctuate with snap-unlock flash. Milestone tap → sets `rarityFilter`.
- `src/components/DiscoveryCard.jsx` — first-run non-blocking card ("You have 250 Gold coins. They're worth something real.").
- `src/components/Store.jsx` — orchestrates phases: `gate` → `primed` → `revealed` (focused hero-only view) → `done` (full track + shelves).
- `src/components/StudioConsole.jsx` — "Monetary policy" section (rarity + emission sliders), metric cards, guardrail rows, "Replay first-run" button.
- `src/index.css` — all `tt-*` styles. Warm-dark store surface (espresso + saffron + chilli) vs cool-dark console (navy + muted cyan-teal). Semantic green/amber/red reserved exclusively for guardrails.

### Design commitments (user-directed)
- **Single theme, two committed surfaces.** No light/dark toggle. Every colour painted explicitly.
- **Fonts**: Fraunces (store display) + Instrument Sans (store body) + IBM Plex Sans + JetBrains Mono (console).
- **Motion budgeted to three places only**: milestone snap-unlock on crossings, coin balance count-up, slider-driven price tween. Nothing decorative.
- **Reward track > shelves** as the visual spine.

## What's been implemented (2026-02-28)
- Economy model with sliders driving store live.
- Discovery flow: gate → primed → revealed (focused Chai Point hero, "on the house", zero cost) → done.
- Reward track with milestone taps as rarity filter + marker crossings unlock flash.
- Three affordability shelves (Free with coins / Unlocked — top up / Keep playing) with `layout` framer-motion transitions between shelves.
- Reward sheet with next-goal confirmation ("N levels → Epic unlocked").
- Studio console with Monetary policy section, guardrails, replay-first-run.
- Success test 1: verified via automation — 5 serves after discovery moves 2 items into "top" shelf.
- Success test 2: verified via automation — Epic slider 500→40, prices and shelf placement update immediately.

## User personas
- **Player**: casual mobile game player skimming the phone in ≤30s. Needs "this is real, not a scam" moment fast.
- **Studio economy team**: needs to tune the coin economy without ambiguity and see live consequences.

## Prioritised backlog (P1 → P2)
- **P1: Category filter inside a tab.** Secondary to affordability but useful.
- **P1: Coin history / expiry timeline** — currently `coinExpiryDays` is set but not surfaced to player.
- **P2: A/B test toggle on console** — hold-out simulation vs live model.
- **P2: Reward inventory redeemed view** — "your claims" pane.
- **P2: Screen-recorded walkthrough export** for demo playback.
