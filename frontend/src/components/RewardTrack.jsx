import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useEconomy } from "@/context/EconomyContext";
import { RARITY_ORDER, RARITY_LABEL, RARITY_ACCENT_STORE } from "@/data/catalogue";
import { Lock, Check } from "lucide-react";

// The reward track: horizontal progression rail from Common → Legendary.
// Milestones are positioned proportionally to their coin price. The balance
// marker slides along the same axis. Crossings punctuate with a snap-unlock flash.
export function RewardTrack() {
  const { state, dispatch, levelsToCoins } = useEconomy();
  const prevBalance = useRef(state.balance);
  const [flashRarity, setFlashRarity] = useState(null);

  const prices = state.rarityPrices;
  const maxPrice = Math.max(...RARITY_ORDER.map((r) => prices[r]));

  const positionFor = (v) => Math.min(100, (v / maxPrice) * 100);
  const markerPos = positionFor(state.balance);

  // Detect crossings on balance change and fire the unlock flash.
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

  const setFilter = (rarity) => {
    dispatch({
      type: "SET_RARITY_FILTER",
      rarity: state.rarityFilter === rarity ? null : rarity,
    });
  };

  return (
    <div className="tt-track" data-testid="reward-track">
      <div className="tt-track-head">
        <div className="tt-track-title">Reward track</div>
        <div className="tt-track-sub">
          Every level served slides you further along.
        </div>
      </div>

      <div className="tt-track-rail-wrap">
        <div className="tt-track-rail" aria-hidden />
        <motion.div
          className="tt-track-rail-fill"
          animate={{ width: `${markerPos}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* marker */}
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

        {/* milestones */}
        {RARITY_ORDER.map((r) => {
          const price = prices[r];
          const pos = positionFor(price);
          const unlocked = state.balance >= price;
          const active = state.rarityFilter === r;
          const levels = levelsToCoins(price);
          return (
            <button
              key={r}
              type="button"
              className={`tt-track-milestone ${unlocked ? "tt-track-milestone-unlocked" : "tt-track-milestone-locked"} ${active ? "tt-track-milestone-active" : ""}`}
              style={{
                left: `${pos}%`,
                "--rarity-accent": RARITY_ACCENT_STORE[r],
              }}
              onClick={() => setFilter(r)}
              data-testid={`milestone-${r}`}
              data-unlocked={unlocked}
            >
              <div className="tt-milestone-label">{RARITY_LABEL[r]}</div>
              <div className="tt-milestone-node">
                <AnimatePresence>
                  {flashRarity === r && (
                    <motion.div
                      className="tt-milestone-flash"
                      initial={{ scale: 0.5, opacity: 0.8 }}
                      animate={{ scale: 3.2, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.85, ease: "easeOut" }}
                    />
                  )}
                </AnimatePresence>
                {unlocked ? (
                  <Check size={11} strokeWidth={3} />
                ) : (
                  <Lock size={9} strokeWidth={2.5} />
                )}
              </div>
              <div className="tt-milestone-meta">
                {unlocked ? (
                  <span className="tt-milestone-price">
                    {price.toLocaleString("en-IN")}
                  </span>
                ) : (
                  <span className="tt-milestone-locked-text">
                    <b>{levels}</b> level{levels === 1 ? "" : "s"}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {state.rarityFilter && (
        <div className="tt-track-filter-row">
          <span
            className="tt-track-filter-chip"
            data-testid="track-filter-chip"
            style={{
              "--rarity-accent": RARITY_ACCENT_STORE[state.rarityFilter],
            }}
          >
            Showing {RARITY_LABEL[state.rarityFilter]} only
            <button
              onClick={() => dispatch({ type: "SET_RARITY_FILTER", rarity: null })}
              className="tt-track-filter-clear"
              data-testid="track-filter-clear"
              aria-label="Clear filter"
            >
              ✕
            </button>
          </span>
        </div>
      )}
    </div>
  );
}
