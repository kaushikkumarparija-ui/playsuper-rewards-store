import { motion } from "framer-motion";
import { useEconomy } from "@/context/EconomyContext";
import { Sparkles, ArrowRight } from "lucide-react";

// The unmissable-but-non-blocking discovery card that slides up after the
// player's first "Serve order" tap. Its whole job is to prove to a first-time
// player that their coins mean something real.
export function DiscoveryCard() {
  const { state, dispatch } = useEconomy();

  return (
    <motion.div
      className="tt-discovery-wrap"
      data-testid="discovery-card"
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="tt-discovery-card">
        <div className="tt-discovery-icon">
          <Sparkles size={16} strokeWidth={2.2} />
        </div>
        <div className="tt-discovery-body">
          <div className="tt-discovery-title">
            You have {state.balance.toLocaleString("en-IN")} Gold coins.
          </div>
          <div className="tt-discovery-sub">
            They're worth something <em>real</em>.
          </div>
        </div>
        <button
          className="tt-discovery-cta"
          onClick={() => dispatch({ type: "OPEN_DISCOVERY_STORE" })}
          data-testid="discovery-show-me-btn"
        >
          Show me
          <ArrowRight size={14} strokeWidth={2.2} />
        </button>
      </div>
    </motion.div>
  );
}
