import { createContext, useContext, useMemo, useReducer } from "react";
import { CATALOGUE, STATUS_TIERS, RARITY_ORDER } from "@/data/catalogue";

const EconomyContext = createContext(null);
export const DISCOVERY_HERO_ID = "beco-towels"; // first-run: Beco is instant, real, sustainable

// Games in the studio's portfolio. One studio, one coin, three titles.
// Emission per level is deliberately different so the breakdown reads real —
// cooking sim rewards volume, board game rewards precision, puzzle rewards session length.
export const GAMES = [
  { id: "tiffintycoon", name: "Tiffin Tycoon", short: "TT", skin: "playsuper",  verb: "Serve",   noun: "orders" },
  { id: "carromclub",   name: "Carrom Club",   short: "CC", skin: "carromclub", verb: "Play",    noun: "boards" },
  { id: "sugarrush",    name: "Sugar Rush",    short: "SR", skin: "sugarrush",  verb: "Match",   noun: "combos" },
];
export const GAME_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g]));

// Cash a player must pay once the coverage ceiling is applied.
// The authored cashPrice is the floor the brand offered; the ceiling can only
// push cash UP, never down — so tightening policy never gives value away.
export function cashDueWith(reward, maxCoinCoverage) {
  const cap = maxCoinCoverage?.[reward.rarity] ?? 100;
  const cashFloor = Math.round(reward.originalPrice * (1 - cap / 100));
  return Math.max(reward.cashPrice, cashFloor);
}

// What share of retail the coins actually end up covering, after the ceiling.
export function coverageWith(reward, maxCoinCoverage) {
  if (!reward.originalPrice) return 0;
  const cash = cashDueWith(reward, maxCoinCoverage);
  return Math.round(((reward.originalPrice - cash) / reward.originalPrice) * 100);
}

const initialState = {
  // MULTI-GAME WALLET — one coin, three balances that sum into the combined pool.
  // Total = 250 preserves the previous single-game default so nothing else shifts.
  balances: { tiffintycoon: 150, carromclub: 60, sugarrush: 40 },
  activeGame: "tiffintycoon",
  emissionByGame: { tiffintycoon: 50, carromclub: 35, sugarrush: 60 },

  level: 8,
  ordersServed: 8,

  conversionRate: 0.15,
  coinExpiryDays: 30,
  rarityPrices: { common: 100, rare: 250, epic: 500, legendary: 1000 },

  // Max share of an item's RETAIL value that coins may cover, by rarity.
  // A coin is a liability somebody has to fund. Letting coins cover 100% of a
  // high-value item means giving away real margin, so the ceiling falls as
  // value rises. The trial tier sits at 100% deliberately: emerging brands
  // fund those outright because what they are buying is a first use, not a sale.
  maxCoinCoverage: { common: 100, rare: 80, epic: 60, legendary: 40 },

  cashbackRatePer100: 20,   // coins granted per ₹100 cash spent
  minRedemption: 100,       // no redemption below this coin floor
  transactionSinkPct: 8,    // % of spent coins destroyed rather than recycled
  statusTiers: STATUS_TIERS,

  // Daily earn cap — the studio's liability control. Uncapped emission
  // would mean unbounded coin liability; the cap is what turns coins from
  // a promise into a bounded obligation.
  dailyEarnCap: 600,
  earnedTodayByGame: { tiffintycoon: 0, carromclub: 0, sugarrush: 0 },
  capResetHours: 6, // visual only — how long until the reset message says "resets"

  discoveryPhase: "done",
  rarityFilter: null,
  playerGoal: null,

  savedAddress: {
    name: "Aarav Mehta",
    line1: "Flat 402, Bandra Heights",
    line2: "Linking Road, Mumbai 400051",
    phone: "+91 98•• ••34",
  },
  savedUpi: "player@ybl",
  gameSkin: "playsuper",
  explainMode: false,

  rewards: CATALOGUE,
  redemptions: [],
  totalCoinsSunk: 0,
};

function currentTierIndex(ordersServed, tiers) {
  let idx = 0;
  for (let i = 0; i < tiers.length; i++) {
    if (ordersServed >= tiers[i].threshold) idx = i;
  }
  return idx;
}

function sumBalances(balances) {
  return Object.values(balances).reduce((a, b) => a + b, 0);
}

// Spend `amount` proportionally across balances using largest-remainder
// rounding, so the split always sums exactly to amount and no game goes
// negative. Returns the new balances and the per-game split (an audit trail
// the checkout screen shows the player).
function splitSpend(balances, amount) {
  const games = Object.keys(balances);
  const total = sumBalances(balances);
  if (amount <= 0 || total <= 0) {
    return { next: { ...balances }, split: Object.fromEntries(games.map((g) => [g, 0])) };
  }
  const raw = {};
  const floor = {};
  games.forEach((g) => {
    raw[g] = (balances[g] / total) * amount;
    floor[g] = Math.floor(raw[g]);
  });
  let allocated = games.reduce((s, g) => s + floor[g], 0);
  let residual = amount - allocated;
  const byFrac = [...games].sort((a, b) => (raw[b] - floor[b]) - (raw[a] - floor[a]));
  let i = 0;
  while (residual > 0 && i < games.length * 2) {
    const g = byFrac[i % games.length];
    if (floor[g] < balances[g]) {
      floor[g] += 1;
      residual -= 1;
    }
    i += 1;
  }
  const next = {};
  games.forEach((g) => { next[g] = Math.max(0, balances[g] - floor[g]); });
  return { next, split: floor };
}

function reducer(state, action) {
  switch (action.type) {
    case "SERVE_ORDER": {
      const tierIdx = currentTierIndex(state.ordersServed, state.statusTiers);
      const mult = state.statusTiers[tierIdx].multiplier;
      const emit = state.emissionByGame[state.activeGame];
      const rawEarn = Math.round(emit * mult);
      // Daily cap gate — level still plays, but coins are 0 once capped.
      const earnedSoFar = state.earnedTodayByGame[state.activeGame] || 0;
      const remaining = Math.max(0, state.dailyEarnCap - earnedSoFar);
      const earned = Math.min(rawEarn, remaining);
      const nextPhase =
        state.discoveryPhase === "gate" ? "primed" : state.discoveryPhase;
      return {
        ...state,
        balances: {
          ...state.balances,
          [state.activeGame]: state.balances[state.activeGame] + earned,
        },
        earnedTodayByGame: {
          ...state.earnedTodayByGame,
          [state.activeGame]: earnedSoFar + earned,
        },
        level: state.level + 1,
        ordersServed: state.ordersServed + 1,
        discoveryPhase: nextPhase,
      };
    }

    case "OPEN_DISCOVERY_STORE":
      return { ...state, discoveryPhase: "revealed" };

    case "REDEEM": {
      const { rewardId } = action;
      const reward = state.rewards.find((r) => r.id === rewardId);
      if (!reward) return state;
      const coinCost = state.rarityPrices[reward.rarity];
      const combined = sumBalances(state.balances);
      if (combined < coinCost) return state;
      const isDiscoveryClaim =
        state.discoveryPhase === "revealed" && rewardId === DISCOVERY_HERO_ID;
      if (!isDiscoveryClaim && coinCost < state.minRedemption) return state;

      const WELCOME_BONUS = 100;
      const actualCoinCost = isDiscoveryClaim ? 0 : coinCost;
      const cashPaid = isDiscoveryClaim
        ? 0
        : cashDueWith(reward, state.maxCoinCoverage);
      const cashback = Math.round((cashPaid / 100) * state.cashbackRatePer100);
      const sunkNow = Math.round((actualCoinCost * state.transactionSinkPct) / 100);

      // Debit the store spend proportionally across games — cashback is NOT
      // credited here so the pill ticks DOWN first; APPLY_CASHBACK fires
      // later so the pill visibly ticks UP after processing. That two-step
      // motion is what turns cashback from a spec into a felt mechanic.
      const { next: afterSpend, split } = splitSpend(state.balances, actualCoinCost);
      const balancesFinal = isDiscoveryClaim
        ? { ...afterSpend, [state.activeGame]: afterSpend[state.activeGame] + WELCOME_BONUS }
        : afterSpend;

      return {
        ...state,
        balances: balancesFinal,
        discoveryPhase: isDiscoveryClaim ? "done" : state.discoveryPhase,
        playerGoal: state.playerGoal === rewardId ? null : state.playerGoal,
        totalCoinsSunk: state.totalCoinsSunk + sunkNow,
        redemptions: [
          ...state.redemptions,
          {
            rewardId, at: Date.now(),
            coinCost: actualCoinCost, cashPaid,
            cashback, cashbackApplied: 0, sunk: sunkNow,
            paymentSplit: split, cashbackGame: state.activeGame,
            welcomeBonus: isDiscoveryClaim ? WELCOME_BONUS : 0,
            rarity: reward.rarity, funder: reward.funder,
            onTheHouse: isDiscoveryClaim,
          },
        ],
      };
    }

    case "APPLY_CASHBACK": {
      // Credits the last redemption's pending cashback to the ACTIVE game
      // that was recorded on it. Idempotent: only applies once.
      const idx = state.redemptions.length - 1;
      if (idx < 0) return state;
      const last = state.redemptions[idx];
      if (!last.cashback || last.cashbackApplied) return state;
      const game = last.cashbackGame;
      return {
        ...state,
        balances: {
          ...state.balances,
          [game]: (state.balances[game] || 0) + last.cashback,
        },
        redemptions: [
          ...state.redemptions.slice(0, idx),
          { ...last, cashbackApplied: last.cashback },
        ],
      };
    }

    case "SET_GOAL":
      return { ...state, playerGoal: state.playerGoal === action.rewardId ? null : action.rewardId };
    case "SET_RARITY_FILTER":
      return { ...state, rarityFilter: action.rarity };

    case "SET_RARITY_PRICE": {
      const MIN_GAP = 40;
      const idx = RARITY_ORDER.indexOf(action.rarity);
      const lower = idx > 0 ? state.rarityPrices[RARITY_ORDER[idx - 1]] : 40;
      const upper = idx < 3 ? state.rarityPrices[RARITY_ORDER[idx + 1]] : 1600;
      const min = lower + (idx > 0 ? MIN_GAP : 0);
      const max = upper - (idx < 3 ? MIN_GAP : 0);
      const clamped = Math.min(Math.max(action.value, min), max);
      return { ...state, rarityPrices: { ...state.rarityPrices, [action.rarity]: clamped } };
    }

    case "SET_COVERAGE": {
      const v = Math.min(100, Math.max(0, action.value));
      return {
        ...state,
        maxCoinCoverage: { ...state.maxCoinCoverage, [action.rarity]: v },
      };
    }

    case "SET_CONVERSION": return { ...state, conversionRate: action.value };
    case "SET_COINS_PER_LEVEL":
      // Studio slider now edits emission for the ACTIVE game only.
      return {
        ...state,
        emissionByGame: {
          ...state.emissionByGame,
          [state.activeGame]: action.value,
        },
      };
    case "SET_EXPIRY": return { ...state, coinExpiryDays: action.value };
    case "SET_CASHBACK": return { ...state, cashbackRatePer100: action.value };
    case "SET_MIN_REDEMPTION": return { ...state, minRedemption: action.value };
    case "SET_SINK_PCT": return { ...state, transactionSinkPct: action.value };
    case "SET_DAILY_CAP": return { ...state, dailyEarnCap: action.value };
    case "RESET_DAILY_EARN":
      return {
        ...state,
        earnedTodayByGame: { tiffintycoon: 0, carromclub: 0, sugarrush: 0 },
      };
    case "SET_GAME_SKIN": return { ...state, gameSkin: action.skin };

    case "SET_ACTIVE_GAME": {
      const g = GAME_BY_ID[action.gameId];
      if (!g) return state;
      // Switching game re-skins the store to that game's identity AND
      // switches which game the player is currently earning in.
      return { ...state, activeGame: g.id, gameSkin: g.skin };
    }

    case "TOGGLE_EXPLAIN": return { ...state, explainMode: !state.explainMode };

    case "UPDATE_ADDRESS":
      return { ...state, savedAddress: { ...state.savedAddress, ...action.patch } };

    case "REPLAY_FIRST_RUN":
      return {
        ...state,
        balances: { tiffintycoon: 100, carromclub: 60, sugarrush: 40 },
        level: 4, ordersServed: 4,
        discoveryPhase: "gate", rarityFilter: null, playerGoal: null,
      };

    // Escape hatch out of the first-run demo. Without it the demo is a
    // one-way trap: it gates the whole store, and the only exit is an action
    // on a different tab that nothing on screen mentions.
    case "EXIT_FIRST_RUN":
      return { ...state, discoveryPhase: "done" };

    default: return state;
  }
}

export function EconomyProvider({ children }) {
  const [rawState, dispatch] = useReducer(reducer, initialState);

  // Derived fields exposed alongside raw state so existing consumers of
  // state.balance and state.coinsPerLevel continue working without changes.
  const state = useMemo(() => {
    const balance = sumBalances(rawState.balances);
    const coinsPerLevel = rawState.emissionByGame[rawState.activeGame];
    return { ...rawState, balance, coinsPerLevel };
  }, [rawState]);

  const helpers = useMemo(() => {
    const coinPriceFor = (r) => state.rarityPrices[r.rarity];
    const isAffordable = (r) => state.balance >= coinPriceFor(r);
    const levelsToUnlock = (r) => {
      if (isAffordable(r)) return 0;
      const gap = coinPriceFor(r) - state.balance;
      const tierIdx = currentTierIndex(state.ordersServed, state.statusTiers);
      const earnPerLevel = state.coinsPerLevel * state.statusTiers[tierIdx].multiplier;
      return Math.ceil(gap / earnPerLevel);
    };
    const levelsToCoins = (target) => {
      if (state.balance >= target) return 0;
      const tierIdx = currentTierIndex(state.ordersServed, state.statusTiers);
      const earnPerLevel = state.coinsPerLevel * state.statusTiers[tierIdx].multiplier;
      return Math.ceil((target - state.balance) / earnPerLevel);
    };
    const belowRedemptionFloor = (r) =>
      state.rarityPrices[r.rarity] < state.minRedemption;
    const currentTier = state.statusTiers[currentTierIndex(state.ordersServed, state.statusTiers)];
    const nextTier =
      state.statusTiers[Math.min(state.statusTiers.length - 1,
        currentTierIndex(state.ordersServed, state.statusTiers) + 1)];

    // Multi-game helpers exposed for the coin-pill breakdown + checkout split.
    const activeGameMeta = GAME_BY_ID[state.activeGame];
    const previewSpendSplit = (amount) => splitSpend(state.balances, amount).split;

    // Coverage ceiling — every surface prices through these, never off
    // reward.cashPrice directly, so the studio's policy actually binds.
    const cashDueFor = (r) => cashDueWith(r, state.maxCoinCoverage);
    const coverageFor = (r) => coverageWith(r, state.maxCoinCoverage);
    const coverageCapFor = (r) => state.maxCoinCoverage[r.rarity] ?? 100;
    const isFullyCovered = (r) => cashDueFor(r) === 0;

    return {
      coinPriceFor, isAffordable, levelsToUnlock, levelsToCoins,
      belowRedemptionFloor, currentTier, nextTier,
      activeGameMeta, previewSpendSplit,
      cashDueFor, coverageFor, coverageCapFor, isFullyCovered,
    };
  }, [state]);

  const value = useMemo(() => ({ state, dispatch, ...helpers }), [state, helpers, dispatch]);
  return <EconomyContext.Provider value={value}>{children}</EconomyContext.Provider>;
}

export function useEconomy() {
  const ctx = useContext(EconomyContext);
  if (!ctx) throw new Error("useEconomy must be used inside EconomyProvider");
  return ctx;
}
