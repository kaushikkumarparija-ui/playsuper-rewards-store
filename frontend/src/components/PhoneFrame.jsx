import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { GameStrip } from "./GameStrip";
import { Store } from "./Store";
import { DiscoveryCard } from "./DiscoveryCard";
import { useEconomy } from "@/context/EconomyContext";

function PhoneInner({ onOpenStudio }) {
  const { state } = useEconomy();
  const [view, setView] = useState("store");

  const goGame = () => {
    setView("game");
    // Briefly pulse the Serve button so the return-to-game landing is felt.
    requestAnimationFrame(() => {
      const btn = document.querySelector('[data-testid="serve-order-btn"]');
      if (btn) {
        btn.classList.add("tt-serve-pulse");
        setTimeout(() => btn.classList.remove("tt-serve-pulse"), 900);
      }
    });
  };

  return (
    <div
      className="tt-phone-screen"
      data-testid="phone-screen"
      data-discovery={state.discoveryPhase}
      data-skin={state.gameSkin}
      data-view={view}
    >
      <div className="tt-view-tabs" role="tablist" data-testid="phone-view-tabs">
        <button
          role="tab"
          aria-selected={view === "game"}
          className={`tt-view-tab ${view === "game" ? "tt-view-tab-active" : ""}`}
          onClick={() => setView("game")}
          data-testid="phone-view-tab-game"
        >
          Game
        </button>
        <button
          role="tab"
          aria-selected={view === "store"}
          className={`tt-view-tab ${view === "store" ? "tt-view-tab-active" : ""}`}
          onClick={() => setView("store")}
          data-testid="phone-view-tab-store"
        >
          Store
        </button>
      </div>

      {view === "game" ? (
        <GameStrip onOpenStore={() => setView("store")} />
      ) : (
        <Store onContinuePlaying={goGame} onOpenStudio={onOpenStudio} />
      )}

      <AnimatePresence>
        {state.discoveryPhase === "primed" && <DiscoveryCard key="discovery" />}
      </AnimatePresence>
    </div>
  );
}

export function PhoneFrame({ onOpenStudio }) {
  const { state } = useEconomy();
  return (
    <div
      data-testid="phone-frame"
      className="tt-phone-outer"
      style={{ width: "100%", maxWidth: 400 }}
      data-skin={state.gameSkin}
    >
      <div className="tt-phone-bezel">
        <div className="tt-phone-notch" />
        <PhoneInner onOpenStudio={onOpenStudio} />
      </div>
      <div className="tt-phone-caption">
        <span className="tt-phone-caption-dot" />
        Live WebView preview · skin: {state.gameSkin}
      </div>
    </div>
  );
}
