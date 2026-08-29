import { createContext, useContext, useMemo, useReducer } from "react";
import { CATALOGUE } from "@/data/catalogue";

const EconomyContext = createContext(null);

// The single free-with-coins reward the discovery flow steers the player to.
// Chosen because it is instant, no address, no cash — the whole "this is real" beat.
export const DISCOVERY_HERO_ID = "chai-point-starter";

const initialState = {
  // gameplay — starts at 200 so the very first serve lands the balance on 250,
  // which is the literal number the discovery card promises.
  balance: 200,
  level: 4,
  ordersServed: 4,

  // economy dials (studio-controlled)
  coinsPerLevel: 50,
  conversionRate: 0.15,
  coinExpiryDays: 30,
  rarityPrices: {
    common: 100,
    rare: 250,
    epic: 500,
    legendary: 1000,
  },

  // discovery / first-run: gate → primed → revealed → done
  discoveryPhase: "gate",

  // rarity filter — set by tapping a milestone on the reward track
  rarityFilter: null,

  // reference + log
  rewards: CATALOGUE,
  redemptions: [],
};

function reducer(state, action) {
  switch (action.type) {
    case "SERVE_ORDER": {
      const nextBalance = state.balance + state.coinsPerLevel;
      // First serve during the "gate" phase → prime the discovery card.
      const nextPhase =
        state.discoveryPhase === "gate" ? "primed" : state.discoveryPhase;
      return {
        ...state,
        balance: nextBalance,
        level: state.level + 1,
        ordersServed: state.ordersServed + 1,
        discoveryPhase: nextPhase,
      };
    }

    case "OPEN_DISCOVERY_STORE":
      // Player tapped "Show me" on the discovery card.
      return { ...state, discoveryPhase: "revealed" };

    case "REDEEM": {
      const { rewardId } = action;
      const reward = state.rewards.find((r) => r.id === rewardId);
      if (!reward) return state;
      const coinCost = state.rarityPrices[reward.rarity];
      if (state.balance < coinCost) return state;

      // The discovery hero is genuinely on the house — the studio funds this
      // one so the player never feels they "lost" anything on their first pull.
      // That is the whole point of the first-run experience.
      const isDiscoveryClaim =
        state.discoveryPhase === "revealed" && rewardId === DISCOVERY_HERO_ID;

      const nextPhase = isDiscoveryClaim ? "done" : state.discoveryPhase;
      const actualCoinCost = isDiscoveryClaim ? 0 : coinCost;

      return {
        ...state,
        balance: state.balance - actualCoinCost,
        discoveryPhase: nextPhase,
        redemptions: [
          ...state.redemptions,
          {
            rewardId,
            at: Date.now(),
            coinCost: actualCoinCost,
            cashPaid: isDiscoveryClaim ? 0 : reward.cashPrice,
            rarity: reward.rarity,
            funder: reward.funder,
            onTheHouse: isDiscoveryClaim,
          },
        ],
      };
    }

    case "SET_RARITY_FILTER":
      return { ...state, rarityFilter: action.rarity };

    case "SET_RARITY_PRICE":
      return {
        ...state,
        rarityPrices: {
          ...state.rarityPrices,
          [action.rarity]: action.value,
        },
      };

    case "SET_CONVERSION":
      return { ...state, conversionRate: action.value };
    case "SET_COINS_PER_LEVEL":
      return { ...state, coinsPerLevel: action.value };
    case "SET_EXPIRY":
      return { ...state, coinExpiryDays: action.value };

    case "REPLAY_FIRST_RUN":
      // Rewind the discovery flow without losing rarityPrices/config edits.
      return {
        ...state,
        balance: 200,
        level: 4,
        ordersServed: 4,
        discoveryPhase: "gate",
        rarityFilter: null,
      };

    default:
      return state;
  }
}

export function EconomyProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const helpers = useMemo(() => {
    const coinPriceFor = (reward) => state.rarityPrices[reward.rarity];
    const isAffordable = (reward) => state.balance >= coinPriceFor(reward);
    const levelsToUnlock = (reward) => {
      if (isAffordable(reward)) return 0;
      const gap = coinPriceFor(reward) - state.balance;
      return Math.ceil(gap / state.coinsPerLevel);
    };
    const levelsToCoins = (target) => {
      if (state.balance >= target) return 0;
      return Math.ceil((target - state.balance) / state.coinsPerLevel);
    };
    return { coinPriceFor, isAffordable, levelsToUnlock, levelsToCoins };
  }, [state.balance, state.coinsPerLevel, state.rarityPrices]);

  const value = useMemo(() => ({ state, dispatch, ...helpers }), [state, helpers]);
  return <EconomyContext.Provider value={value}>{children}</EconomyContext.Provider>;
}

export function useEconomy() {
  const ctx = useContext(EconomyContext);
  if (!ctx) throw new Error("useEconomy must be used inside EconomyProvider");
  return ctx;
}
