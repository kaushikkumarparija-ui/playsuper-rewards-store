import { useState, useEffect } from "react";
import { EconomyProvider, useEconomy } from "@/context/EconomyContext";
import { PhoneFrame } from "./PhoneFrame";
import { PlayerNotes } from "./PlayerNotes";
import { StudioConsole } from "./StudioConsole";

function Shell({ mode, setMode }) {
  const { state, dispatch } = useEconomy();

  // Mirror the skin onto <body>. The goal bar, the WHY button and the Explain
  // cards are portalled straight into document.body, so they sit OUTSIDE
  // .tt-root and every `[data-skin="..."] .tt-x` rule silently fails to match
  // — leaving them rendering the cyberpunk defaults on a light skin.
  useEffect(() => {
    document.body.setAttribute("data-skin", state.gameSkin);
    return () => document.body.removeAttribute("data-skin");
  }, [state.gameSkin]);

  // Mirror the mode too, for the same reason: portalled UI (the WHY sheet and
  // its button) cannot see .tt-mode-* on .tt-root, so it had no way to get out
  // of the way when the player switched to Studio.
  useEffect(() => {
    document.body.setAttribute("data-mode", mode);
    return () => document.body.removeAttribute("data-mode");
  }, [mode]);

  return (
    <div
      className={`tt-root tt-mode-${mode}`}
      data-testid="tt-root"
      data-mode={mode}
      data-skin={state.gameSkin}
      data-explain={state.explainMode ? "on" : "off"}
    >
      <header className="tt-topbar">
        <div className="tt-topbar-brand">
          <span className="tt-topbar-logo">TT</span>
          <div className="tt-topbar-brandtxt">
            <div className="tt-topbar-brandline">Tiffin Tycoon</div>
            <div className="tt-topbar-brandsub">Rewards prototype</div>
          </div>
        </div>

        <div className="tt-mode-switch" role="tablist" data-testid="mode-switch">
          <button role="tab" aria-selected={mode === "player"}
            className={`tt-mode-btn ${mode === "player" ? "tt-mode-btn-active" : ""}`}
            onClick={() => setMode("player")} data-testid="mode-player-btn">
            Player
          </button>
          <button role="tab" aria-selected={mode === "studio"}
            className={`tt-mode-btn ${mode === "studio" ? "tt-mode-btn-active" : ""}`}
            onClick={() => setMode("studio")} data-testid="mode-studio-btn">
            Studio
          </button>
        </div>

        <div className="tt-topbar-meta">
          <button
            className={`tt-explain-toggle ${state.explainMode ? "tt-explain-toggle-on" : ""}`}
            onClick={() => dispatch({ type: "TOGGLE_EXPLAIN" })}
            data-testid="explain-toggle"
            aria-pressed={state.explainMode}
          >
            <span className="tt-explain-toggle-dot" />
            Explain
          </button>
          <span className="tt-topbar-meta-txt">
            <span className="tt-topbar-meta-dot" />
            One shared economy · both surfaces
          </span>
        </div>
      </header>

      <main className="tt-main">
        <div className="tt-left"><PhoneFrame onOpenStudio={() => setMode("studio")} /></div>
        <div className="tt-right">
          {mode === "player"
            ? <PlayerNotes onOpenStudio={() => setMode("studio")} />
            : <StudioConsole />}
        </div>
      </main>
    </div>
  );
}

export default function TiffinTycoon() {
  const [mode, setMode] = useState("player");
  return (
    <EconomyProvider>
      <Shell mode={mode} setMode={setMode} />
    </EconomyProvider>
  );
}
