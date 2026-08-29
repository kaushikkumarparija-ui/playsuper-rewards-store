import { createContext, useContext, useMemo, useReducer } from "react";
import { CATALOGUE, STATUS_TIERS, RARITY_ORDER } from "@/data/catalogue";

const EconomyContext = createContext(null);
export const DISCOVERY_HERO_ID = "beco-towels"; // first-run: Beco is instant, real, sustainable

const initialState = {
  balance: 250,
  level: 8,
  ordersServed: 8,

  coinsPerLevel: 50,
  conversionRate: 0.15,
  coinExpiryDays: 30,
  rarityPrices: { common: 100, rare: 250, epic: 500, legendary: 1000 },

  // NEW LEVERS
  cashbackRatePer100: 20,   // coins granted per ₹100 cash spent
  minRedemption: 100,       // no redemption below this coin floor
  transactionSinkPct: 8,    // % of spent coins destroyed rather than recycled
  statusTiers: STATUS_TIERS,

  discoveryPhase: "done",
  rarityFilter: null,
  playerGoal: null,

  savedAddress: {
    name: "Aarav Mehta",
    line1: "Flat 402, Neo-Bandra Heights",
    line2: "Sector 7, Neo-Mumbai 400051",
    phone: "+91 98•• ••34",
  },
  savedUpi: "player@ybl",
  gameSkin: "playsuper",
  explainMode: false,

  rewards: CATALOGUE,
  redemptions: [],
  totalCoinsSunk: 0, // audit trail for the sink metric
};

function currentTierIndex(ordersServed, tiers) {
  let idx = 0;
  for (let i = 0; i < tiers.length; i++) {
    if (ordersServed >= tiers[i].threshold) idx = i;
  }
  return idx;
}

function reducer(state, action) {
  switch (action.type) {
    case "SERVE_ORDER": {
      const tierIdx = currentTierIndex(state.ordersServed, state.statusTiers);
      const mult = state.statusTiers[tierIdx].multiplier;
      const earned = Math.round(state.coinsPerLevel * mult);
      const nextPhase =
        state.discoveryPhase === "gate" ? "primed" : state.discoveryPhase;
      return {
        ...state,
        balance: state.balance + earned,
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
      if (state.balance < coinCost) return state;
      // Enforce min redemption floor unless it's the discovery gift.
      const isDiscoveryClaim =
        state.discoveryPhase === "revealed" && rewardId === DISCOVERY_HERO_ID;
      if (!isDiscoveryClaim && coinCost < state.minRedemption) return state;

      // Discovery = fully on us + an endowed 100-coin welcome bonus that visibly lands on the track.
      const WELCOME_BONUS = 100;
      const actualCoinCost = isDiscoveryClaim ? 0 : coinCost;
      const cashPaid = isDiscoveryClaim ? 0 : reward.cashPrice;

      // Cashback: any cash paid grants bonus coins back at the studio-set rate.
      const cashback = Math.round((cashPaid / 100) * state.cashbackRatePer100);

      // Transaction sink: % of coins spent is destroyed (never returns to circulation).
      const sunkNow = Math.round((actualCoinCost * state.transactionSinkPct) / 100);

      const newBalance =
        state.balance - actualCoinCost + cashback + (isDiscoveryClaim ? WELCOME_BONUS : 0);

      return {
        ...state,
        balance: newBalance,
        discoveryPhase: isDiscoveryClaim ? "done" : state.discoveryPhase,
        playerGoal: state.playerGoal === rewardId ? null : state.playerGoal,
        totalCoinsSunk: state.totalCoinsSunk + sunkNow,
        redemptions: [
          ...state.redemptions,
          {
            rewardId, at: Date.now(),
            coinCost: actualCoinCost, cashPaid,
            cashback, sunk: sunkNow,
            welcomeBonus: isDiscoveryClaim ? WELCOME_BONUS : 0,
            rarity: reward.rarity, funder: reward.funder,
            onTheHouse: isDiscoveryClaim,
          },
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

    case "SET_CONVERSION": return { ...state, conversionRate: action.value };
    case "SET_COINS_PER_LEVEL": return { ...state, coinsPerLevel: action.value };
    case "SET_EXPIRY": return { ...state, coinExpiryDays: action.value };
    case "SET_CASHBACK": return { ...state, cashbackRatePer100: action.value };
    case "SET_MIN_REDEMPTION": return { ...state, minRedemption: action.value };
    case "SET_SINK_PCT": return { ...state, transactionSinkPct: action.value };
    case "SET_GAME_SKIN": return { ...state, gameSkin: action.skin };
    case "TOGGLE_EXPLAIN": return { ...state, explainMode: !state.explainMode };

    case "UPDATE_ADDRESS":
      return { ...state, savedAddress: { ...state.savedAddress, ...action.patch } };

    case "REPLAY_FIRST_RUN":
      return {
        ...state,
        balance: 200, level: 4, ordersServed: 4,
        discoveryPhase: "gate", rarityFilter: null, playerGoal: null,
      };

    default: return state;
  }
}

export function EconomyProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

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
    return { coinPriceFor, isAffordable, levelsToUnlock, levelsToCoins, belowRedemptionFloor, currentTier, nextTier };
  }, [state]);

  const value = useMemo(() => ({ state, dispatch, ...helpers }), [state, helpers]);
  return <EconomyContext.Provider value={value}>{children}</EconomyContext.Provider>;
}

export function useEconomy() {
  const ctx = useContext(EconomyContext);
  if (!ctx) throw new Error("useEconomy must be used inside EconomyProvider");
  return ctx;
}
