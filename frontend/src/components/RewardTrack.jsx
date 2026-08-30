import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useEconomy } from "@/context/EconomyContext";
import { RARITY_ORDER, RARITY_LABEL, RARITY_LABEL_SHORT, RARITY_ACCENT_STORE, MILESTONE_POS } from "@/data/catalogue";
import { Lock, Check, X as XIcon, Crosshair } from "lucide-react";
import { ExplainDot } from "./ExplainDot";

// Compressed non-linear position: gaps between rarities shrink toward Legendary.
// Rarity index → fixed % on track. Balance interpolates between nearest milestones.
function balancePosition(balance, prices) {
  const points = RARITY_ORDER.map((r, i) => ({
    price: prices[r], pos: MILESTONE_POS[i],
  }));
  points.unshift({ price: 0, pos: 0 });
  if (balance >= points[points.length - 1].price) return points[points.length - 1].pos;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    if (balance >= a.price && balance < b.price) {
      const t = (balance - a.price) / (b.price - a.price);
      return a.pos + t * (b.pos - a.pos);
    }
  }
  return 0;
}

export function RewardTrack() {
  const { state, dispatch, levelsToCoins } = useEconomy();
  const prevBalance = useRef(state.balance);
  const [flashRarity, setFlashRarity] = useState(null);

  const prices = state.rarityPrices;
  const goalReward = state.playerGoal
    ? state.rewards.find((r) => r.id === state.playerGoal)
    : null;
  const goalCost = goalReward ? prices[goalReward.rarity] : 0;
  const goalPos = goalReward ? balancePosition(goalCost, prices) : 0;
  const markerPos = balancePosition(state.balance, prices);

  useEffect(() => {
    for (const r of RARITY_ORDER) {
      const p = prices[r];
      if (prevBalance.current < p && state.balance >= p) {
        setFlashRarity(r);
        window.setTimeout(() => setFlashRarity(null), 900);
        break;
      }
    }
    prevBalance.current = state.balance;
  }, [state.balance, prices]);

  const setFilter = (r) =>
    dispatch({ type: "SET_RARITY_FILTER", rarity: state.rarityFilter === r ? null : r });
  const clearGoal = (e) => { e.stopPropagation(); dispatch({ type: "SET_GOAL", rewardId: state.playerGoal }); };

  return (
    <div className="tt-track" data-testid="reward-track">
      <div className="tt-track-head">
        <div className="tt-track-title">
          Reward track
          <ExplainDot id="reward-track" />
        </div>
        <div className="tt-track-combined" data-testid="track-combined">
          Combined across 3 games
        </div>
      </div>

      <div className="tt-track-rail-wrap">
        <div className="tt-track-rail" aria-hidden />
        <motion.div
          className="tt-track-rail-fill"
          animate={{ width: `${markerPos}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />

        {goalReward && (
          <motion.div
            className="tt-track-goal"
            data-testid="track-goal"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0, left: `${goalPos}%` }}
            transition={{ duration: 0.4 }}
          >
            <div className="tt-track-goal-flag">
              <Crosshair size={10} strokeWidth={2.6} />
              <span className="tt-track-goal-name">
                {goalReward.brand} · {goalReward.name}
              </span>
              <button className="tt-track-goal-clear" onClick={clearGoal}
                data-testid="track-goal-clear" aria-label="Clear goal">
                <XIcon size={9} strokeWidth={2.5} />
              </button>
            </div>
            <div className="tt-track-goal-stem" />
          </motion.div>
        )}

        <motion.div
          className="tt-track-marker"
          animate={{ left: `${markerPos}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          data-testid="track-marker"
        >
          <div className="tt-track-marker-pill">
            {state.balance.toLocaleString("en-IN")}
            <span>🪙</span>
          </div>
          <div className="tt-track-marker-stem" />
        </motion.div>

        {RARITY_ORDER.map((r, i) => {
          const price = prices[r];
          const pos = MILESTONE_POS[i];
          const unlocked = state.balance >= price;
          const active = state.rarityFilter === r;
          const levels = levelsToCoins(price);
          return (
            <button
              key={r}
              type="button"
              className={`tt-track-milestone ${unlocked ? "tt-track-milestone-unlocked" : "tt-track-milestone-locked"} ${active ? "tt-track-milestone-active" : ""}`}
              style={{ left: `${pos}%`, "--rarity-accent": RARITY_ACCENT_STORE[r] }}
              onClick={() => setFilter(r)}
              data-testid={`milestone-${r}`}
              data-unlocked={unlocked}
            >
              <div className="tt-milestone-node">
                <AnimatePresence>
                  {flashRarity === r && (
                    <motion.div className="tt-milestone-flash"
                      initial={{ scale: 0.5, opacity: 0.8 }}
                      animate={{ scale: 3.2, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.85, ease: "easeOut" }} />
                  )}
                </AnimatePresence>
                {unlocked ? <Check size={11} strokeWidth={3} /> : <Lock size={9} strokeWidth={2.5} />}
              </div>
              <div className="tt-milestone-label">
                <span className="tt-milestone-label-full">{RARITY_LABEL[r]}</span>
                <span className="tt-milestone-label-short">{RARITY_LABEL_SHORT[r]}</span>
              </div>
              <div className="tt-milestone-meta">
                {unlocked
                  ? <span className="tt-milestone-price">{price.toLocaleString("en-IN")}</span>
                  : <span className="tt-milestone-locked-text"><b>{levels}</b> lvl</span>}
              </div>
            </button>
          );
        })}
      </div>

      <div className="tt-track-tagline" data-testid="track-tagline">
        You're closer than you think.
      </div>

      {state.rarityFilter && (
        <div className="tt-track-filter-row">
          <span className="tt-track-filter-chip" data-testid="track-filter-chip"
            style={{ "--rarity-accent": RARITY_ACCENT_STORE[state.rarityFilter] }}>
            Showing {RARITY_LABEL[state.rarityFilter]} only
            <button onClick={() => dispatch({ type: "SET_RARITY_FILTER", rarity: null })}
              className="tt-track-filter-clear" data-testid="track-filter-clear" aria-label="Clear filter">✕</button>
          </span>
        </div>
      )}
    </div>
  );
}
