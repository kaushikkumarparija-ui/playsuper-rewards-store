import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useEconomy } from "@/context/EconomyContext";
import { Zap, Target } from "lucide-react";

export function GameStrip() {
  const { state, dispatch, levelsToUnlock, coinPriceFor } = useEconomy();
  const [toasts, setToasts] = useState([]);

  const goalReward = state.playerGoal
    ? state.rewards.find((r) => r.id === state.playerGoal)
    : null;
  const goalLevels = goalReward ? levelsToUnlock(goalReward) : 0;

  const serve = () => {
    const suppressToast = state.discoveryPhase === "gate";
    dispatch({ type: "SERVE_ORDER" });
    if (suppressToast) return;
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, amount: state.coinsPerLevel }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 1100);
  };

  return (
    <div className="tt-gamestrip" data-testid="game-strip">
      <div className="tt-gamestrip-scan" aria-hidden />

      <div className="tt-gamestrip-badge" aria-hidden>
        <div className="tt-gamestrip-badge-inner">
          <Zap size={18} strokeWidth={2.2} />
        </div>
        <div className="tt-gamestrip-steam" />
        <div className="tt-gamestrip-steam tt-gamestrip-steam-2" />
      </div>

      <div className="tt-gamestrip-info">
        <div className="tt-gamestrip-label">
          NEO-TIFFIN <span className="tt-gamestrip-slash">/</span>{" "}
          <span className="tt-gamestrip-locale">Neo-Mumbai 2087</span>
        </div>
        <div className="tt-gamestrip-level" data-testid="game-level">
          LVL <b>{state.level}</b> · {state.ordersServed} orders
        </div>
        {goalReward && (
          <div className="tt-gamestrip-goal" data-testid="gamestrip-goal">
            <Target size={10} strokeWidth={2.4} />
            <span className="tt-gamestrip-goal-name">
              {goalReward.name}
            </span>
            <span className="tt-gamestrip-goal-dist">
              — {goalLevels} lvl{goalLevels === 1 ? "" : "s"} away
            </span>
          </div>
        )}
      </div>

      <button onClick={serve} className="tt-serve-btn" data-testid="serve-order-btn">
        Serve
      </button>

      <div className="tt-toast-lane" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              className="tt-coin-toast"
              data-testid="coin-toast"
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: -18, scale: 1 }}
              exit={{ opacity: 0, y: -34 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              +{t.amount} <span className="tt-coin-toast-icon">🪙</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="tt-gamestrip-disclaimer" data-testid="game-disclaimer">
        SIM_LOOP · stands in for host game
      </div>
    </div>
  );
}
