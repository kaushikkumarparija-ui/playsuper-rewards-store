import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useEconomy, GAMES } from "@/context/EconomyContext";
import { Zap, Target } from "lucide-react";
import { ExplainDot } from "./ExplainDot";
import { GameIcon } from "./SkinIcons";

const GAME_ICON = {
  tiffintycoon: "tiffintycoon",
  carromclub: "carromclub",
  sugarrush: "sugarrush",
};

export function GameStrip({ onOpenStore }) {
  const { state, dispatch, levelsToUnlock, activeGameMeta } = useEconomy();
  const [toasts, setToasts] = useState([]);

  const goalReward = state.playerGoal
    ? state.rewards.find((r) => r.id === state.playerGoal)
    : null;
  const goalLevels = goalReward ? levelsToUnlock(goalReward) : 0;

  const earnedToday = state.earnedTodayByGame[state.activeGame] || 0;
  const capped = earnedToday >= state.dailyEarnCap;
  const capPct = Math.min(100, Math.round((earnedToday / state.dailyEarnCap) * 100));

  const serve = () => {
    const suppressToast = state.discoveryPhase === "gate";
    dispatch({ type: "SERVE_ORDER" });
    if (suppressToast) return;
    // When capped, the level still plays but no coins are minted — show
    // the "cap reached" message instead of a coin toast.
    const id = Date.now() + Math.random();
    const MAX_TOASTS = 3;
    setToasts((t) => [
      ...t,
      capped
        ? {
            id,
            capped: true,
            gameId: state.activeGame,
            gameShort: activeGameMeta?.short || "TT",
            gameName: activeGameMeta?.name || "Tiffin Tycoon",
          }
        : {
            id,
            amount: state.coinsPerLevel,
            gameId: state.activeGame,
            gameShort: activeGameMeta?.short || "TT",
            gameName: activeGameMeta?.name || "Tiffin Tycoon",
          },
    ].slice(-MAX_TOASTS));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 1600);
  };

  return (
    <div className="tt-gamestrip" data-testid="game-strip">
      <div className="tt-gamestrip-scan" aria-hidden />

      {/* Game switcher — three titles in the studio's portfolio */}
      <div className="tt-gamestrip-switcher" data-testid="game-switcher">
        {GAMES.map((g) => {
          const active = g.id === state.activeGame;
          return (
            <button
              key={g.id}
              type="button"
              className={`tt-gamestrip-switch ${active ? "tt-gamestrip-switch-active" : ""}`}
              onClick={() => dispatch({ type: "SET_ACTIVE_GAME", gameId: g.id })}
              data-testid={`game-switch-${g.id}`}
              aria-pressed={active}
              title={g.name}
            >
              <GameIcon id={g.id} size={18} />
              <span className="tt-gamestrip-switch-name">{g.name}</span>
            </button>
          );
        })}
      </div>

      <div className="tt-gamestrip-body">
        <div className="tt-gamestrip-badge" aria-hidden>
          <div className="tt-gamestrip-badge-inner">
            <Zap size={18} strokeWidth={2.2} />
          </div>
          <div className="tt-gamestrip-steam" />
          <div className="tt-gamestrip-steam tt-gamestrip-steam-2" />
        </div>

        <div className="tt-gamestrip-info">
          <div className="tt-gamestrip-label">
            {activeGameMeta?.name || "Tiffin Tycoon"} <span className="tt-gamestrip-slash">·</span>{" "}
            <span className="tt-gamestrip-locale">Lvl {state.level}</span>
          </div>
          <div className="tt-gamestrip-level" data-testid="game-level">
            {state.ordersServed} {activeGameMeta?.noun || "orders"} served
          </div>
          <div
            className={`tt-gamestrip-cap ${capped ? "tt-gamestrip-cap-full" : ""}`}
            data-testid="daily-earn-meter"
          >
            <div className="tt-gamestrip-cap-label">
              Daily earn <span className="tt-gamestrip-cap-nums">{earnedToday} / {state.dailyEarnCap}</span>
            </div>
            <div className="tt-gamestrip-cap-bar" aria-hidden>
              <div
                className="tt-gamestrip-cap-fill"
                style={{ width: `${capPct}%` }}
              />
            </div>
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

        <div className="tt-gamestrip-actions">
          <button onClick={serve} className="tt-serve-btn" data-testid="serve-order-btn">
            {activeGameMeta?.verb || "Serve"}
          </button>
          <ExplainDot id="serve-button" />
        </div>
      </div>

      <div className="tt-toast-lane" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              className={`tt-coin-toast ${t.capped ? "tt-coin-toast-capped" : ""}`}
              data-testid={t.capped ? "cap-toast" : "coin-toast"}
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: -20, scale: 1 }}
              exit={{ opacity: 0, y: -38 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
              {t.capped ? (
                <>
                  <span className="tt-coin-toast-badge tt-coin-toast-badge-icon">
                    <GameIcon id={t.gameId} size={16} />
                  </span>
                  <span className="tt-coin-toast-cap-msg">
                    Daily cap reached — resets in {state.capResetHours}h
                  </span>
                </>
              ) : (
                <>
                  <span className="tt-coin-toast-badge tt-coin-toast-badge-icon">
                    <GameIcon id={t.gameId} size={16} />
                  </span>
                  <span className="tt-coin-toast-amt">+{t.amount}</span>
                  <span className="tt-coin-toast-icon">🪙</span>
                  <span className="tt-coin-toast-arrow" aria-hidden>→</span>
                  <span className="tt-coin-toast-game">{t.gameName}</span>
                </>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="tt-gamestrip-disclaimer" data-testid="game-disclaimer">
        Simulated gameplay · stands in for host game
      </div>

      {onOpenStore && (
        <button
          type="button"
          className="tt-gamestrip-openstore"
          onClick={onOpenStore}
          data-testid="open-store-btn"
        >
          Open rewards market
          <span aria-hidden>→</span>
        </button>
      )}
    </div>
  );
}
