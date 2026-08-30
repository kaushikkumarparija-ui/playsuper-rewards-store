import { motion } from "framer-motion";
import { CountingNumber } from "./CountingNumber";
import { useEconomy } from "@/context/EconomyContext";
import { RARITY_ACCENT_STORE, RARITY_LABEL } from "@/data/catalogue";
import { Sparkles, Crosshair } from "lucide-react";
import { ExplainDot } from "./ExplainDot";
import { ProductGlyph } from "./SkinIcons";

export function RewardCard({ reward, shelf, onOpen }) {
  const { coinPriceFor, levelsToUnlock, cashDueFor, state, dispatch } = useEconomy();
  const coinCost = coinPriceFor(reward);
  const accent = RARITY_ACCENT_STORE[reward.rarity];
  const cashDue = cashDueFor(reward);
  const savings = Math.max(0, reward.originalPrice - cashDue);
  const locked = shelf === "keep";
  const levels = levelsToUnlock(reward);
  const progress = Math.min(100, Math.round((state.balance / coinCost) * 100));
  const isGoal = state.playerGoal === reward.id;

  const toggleGoal = (e) => {
    e.stopPropagation();
    dispatch({ type: "SET_GOAL", rewardId: reward.id });
  };

  const onCardKey = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen(reward);
    }
  };

  return (
    <motion.div
      role="button"
      tabIndex={0}
      layout
      layoutId={`card-${reward.id}`}
      onClick={() => onOpen(reward)}
      onKeyDown={onCardKey}
      className={`tt-card ${locked ? "tt-card-locked" : ""}`}
      data-testid={`reward-card-${reward.id}`}
      data-shelf={shelf}
      transition={{ layout: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } }}
      whileHover={{ y: -2 }}
      style={{ "--rarity-accent": accent, cursor: "pointer" }}
    >
      <div className="tt-card-thumb" style={{ background: reward.color }}>
        <div className="tt-card-glyph" aria-hidden>
          <ProductGlyph category={reward.category} size={64} />
        </div>
        <span className="tt-card-brand">{reward.brand}</span>
        {reward.funder === "emerging" && (
          <span className="tt-card-newbrand" data-testid="new-brand-badge">
            <Sparkles size={10} strokeWidth={2.2} />
            New brand
            <ExplainDot id="new-brand" />
          </span>
        )}
        <span className="tt-card-rarity">{RARITY_LABEL[reward.rarity]}</span>

        {locked && (
          <button
            type="button"
            onClick={toggleGoal}
            className={`tt-card-goalbtn ${isGoal ? "tt-card-goalbtn-active" : ""}`}
            data-testid={`goal-btn-${reward.id}`}
            aria-label={isGoal ? "Remove as goal" : "Set as goal"}
            title={isGoal ? "Active goal" : "Set as goal"}
          >
            <Crosshair size={12} strokeWidth={isGoal ? 2.6 : 2} />
          </button>
        )}
      </div>

      <div className="tt-card-body">
        <div className="tt-card-name">{reward.name}</div>

        <div className="tt-card-price-row">
          <ExplainDot id="price-format" />
          {cashDue > 0 ? (
            <span className="tt-card-price">
              ₹{cashDue.toLocaleString("en-IN")}
              <span className="tt-card-plus">+</span>
              <span className="tt-card-coins">
                <CountingNumber value={coinCost} />
                <span className="tt-card-coin-icon">🪙</span>
              </span>
            </span>
          ) : (
            <span className="tt-card-price">
              <span className="tt-card-coins tt-card-coins-solo">
                <CountingNumber value={coinCost} />
                <span className="tt-card-coin-icon">🪙</span>
              </span>
              <span className="tt-card-free-tag">
                {reward.funder === "emerging" ? "Brand-funded trial" : "Free with coins"}
              </span>
            </span>
          )}
        </div>

        {savings > 0 && (
          <div className="tt-card-savings-row">
            <span className="tt-card-strike">
              ₹{reward.originalPrice.toLocaleString("en-IN")}
            </span>
            <span className="tt-card-savings">
              ₹{savings.toLocaleString("en-IN")} OFF
            </span>
          </div>
        )}

        {locked && (
          <div className="tt-card-lock">
            <div className="tt-card-lock-text">
              <span className="tt-card-lock-levels">{levels}</span>
              <span> levels → unlocked</span>
              <ExplainDot id="levels-to-unlock" />
            </div>
            <div className="tt-card-lock-bar">
              <motion.div
                className="tt-card-lock-fill"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              />
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
