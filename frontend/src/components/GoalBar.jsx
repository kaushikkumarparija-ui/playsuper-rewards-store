import { motion } from "framer-motion";
import { createPortal } from "react-dom";
import { useEconomy } from "@/context/EconomyContext";
import { RARITY_ORDER } from "@/data/catalogue";
import { Target, ChevronRight } from "lucide-react";

// Sticky bottom goal bar — mobile only via CSS. Shows active goal or nearest locked milestone.
export function GoalBar() {
  const { state, coinPriceFor, levelsToUnlock, levelsToCoins } = useEconomy();

  const activeGoal = state.playerGoal
    ? state.rewards.find((r) => r.id === state.playerGoal)
    : null;

  let target = null;
  if (activeGoal) {
    target = {
      title: `${activeGoal.brand} · ${activeGoal.name}`,
      price: coinPriceFor(activeGoal),
      levels: levelsToUnlock(activeGoal),
      href: `reward-card-${activeGoal.id}`,
      isGoal: true,
    };
  } else {
    // Nearest locked milestone
    for (const r of RARITY_ORDER) {
      const p = state.rarityPrices[r];
      if (state.balance < p) {
        target = {
          title: `${r[0].toUpperCase() + r.slice(1)} tier`,
          price: p,
          levels: levelsToCoins(p),
          href: null,
          isGoal: false,
        };
        break;
      }
    }
  }

  if (!target) return null;
  const progress = Math.min(100, Math.round((state.balance / target.price) * 100));

  const onTap = () => {
    if (!target.href) return;
    const el = document.querySelector(`[data-testid="${target.href}"]`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return createPortal(
    <button
      className="tt-goalbar"
      onClick={onTap}
      data-testid="goal-bar"
      data-mode={target.isGoal ? "goal" : "milestone"}
    >
      <motion.div
        className="tt-goalbar-fill"
        animate={{ width: `${progress}%` }}
        transition={{ duration: 0.4 }}
      />
      <div className="tt-goalbar-content">
        <div className="tt-goalbar-icon">
          <Target size={14} strokeWidth={2.4} />
        </div>
        <div className="tt-goalbar-text">
          <div className="tt-goalbar-title">{target.title}</div>
          <div className="tt-goalbar-meta">
            {target.levels === 0
              ? "Ready to redeem"
              : `${target.levels} level${target.levels === 1 ? "" : "s"} away`}
            <span className="tt-goalbar-sep"> · </span>
            <span className="tt-goalbar-progress">
              {state.balance.toLocaleString("en-IN")}/{target.price.toLocaleString("en-IN")}
            </span>
          </div>
        </div>
        <ChevronRight size={16} className="tt-goalbar-arrow" />
      </div>
    </button>,
    document.body
  );
}
