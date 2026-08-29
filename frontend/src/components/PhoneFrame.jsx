import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { GameStrip } from "./GameStrip";
import { Store } from "./Store";
import { DiscoveryCard } from "./DiscoveryCard";
import { useEconomy } from "@/context/EconomyContext";

function PhoneInner() {
  const { state } = useEconomy();
  return (
    <div className="tt-phone-screen" data-testid="phone-screen" data-discovery={state.discoveryPhase}>
      <GameStrip />
      <Store />
      <AnimatePresence>
        {state.discoveryPhase === "primed" && <DiscoveryCard key="discovery" />}
      </AnimatePresence>
    </div>
  );
}

export function PhoneFrame() {
  return (
    <div data-testid="phone-frame" className="tt-phone-outer" style={{ width: "100%", maxWidth: 400 }}>
      <div className="tt-phone-bezel">
        <div className="tt-phone-notch" />
        <PhoneInner />
      </div>
      <div className="tt-phone-caption">
        <span className="tt-phone-caption-dot" />
        Live WebView preview
      </div>
    </div>
  );
}
