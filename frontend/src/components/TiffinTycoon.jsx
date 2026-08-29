import { useState } from "react";
import { EconomyProvider } from "@/context/EconomyContext";
import { PhoneFrame } from "./PhoneFrame";
import { PlayerNotes } from "./PlayerNotes";
import { StudioConsole } from "./StudioConsole";

export default function TiffinTycoon() {
  const [mode, setMode] = useState("player");

  return (
    <EconomyProvider>
      <div className={`tt-root tt-mode-${mode}`} data-testid="tt-root" data-mode={mode}>
        <header className="tt-topbar">
          <div className="tt-topbar-brand">
            <span className="tt-topbar-logo">TT</span>
            <div className="tt-topbar-brandtxt">
              <div className="tt-topbar-brandline">Tiffin Tycoon</div>
              <div className="tt-topbar-brandsub">Rewards prototype</div>
            </div>
          </div>

          <div className="tt-mode-switch" role="tablist" data-testid="mode-switch">
            <button
              role="tab"
              aria-selected={mode === "player"}
              className={`tt-mode-btn ${mode === "player" ? "tt-mode-btn-active" : ""}`}
              onClick={() => setMode("player")}
              data-testid="mode-player-btn"
            >
              Player
            </button>
            <button
              role="tab"
              aria-selected={mode === "studio"}
              className={`tt-mode-btn ${mode === "studio" ? "tt-mode-btn-active" : ""}`}
              onClick={() => setMode("studio")}
              data-testid="mode-studio-btn"
            >
              Studio
            </button>
          </div>

          <div className="tt-topbar-meta">
            <span className="tt-topbar-meta-dot" />
            One shared economy · both surfaces
          </div>
        </header>

        <main className="tt-main">
          <div className="tt-left">
            <PhoneFrame />
          </div>
          <div className="tt-right">
            {mode === "player" ? (
              <PlayerNotes onOpenStudio={() => setMode("studio")} />
            ) : (
              <StudioConsole />
            )}
          </div>
        </main>
      </div>
    </EconomyProvider>
  );
}
