import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useEconomy } from "@/context/EconomyContext";
import { ChefHat } from "lucide-react";

export function GameStrip() {
  const { state, dispatch } = useEconomy();
  const [toasts, setToasts] = useState([]);

  const serve = () => {
    // If we're in the initial "gate" phase, the first serve should NOT show
    // the ordinary +coin toast. The discovery card is the celebration.
    const suppressToast = state.discoveryPhase === "gate";
    dispatch({ type: "SERVE_ORDER" });
    if (suppressToast) return;

    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, amount: state.coinsPerLevel }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 1100);
  };

  return (
    <div className="tt-gamestrip" data-testid="game-strip">
      <div className="tt-gamestrip-plate" aria-hidden>
        <div className="tt-gamestrip-plate-inner">
          <ChefHat size={22} strokeWidth={1.6} />
        </div>
        <div className="tt-gamestrip-steam" />
        <div className="tt-gamestrip-steam tt-gamestrip-steam-2" />
      </div>

      <div className="tt-gamestrip-info">
        <div className="tt-gamestrip-label">Tiffin Tycoon</div>
        <div className="tt-gamestrip-level" data-testid="game-level">
          Level <b>{state.level}</b> · {state.ordersServed} orders served
        </div>
      </div>

      <button onClick={serve} className="tt-serve-btn" data-testid="serve-order-btn">
        Serve order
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
    </div>
  );
}
