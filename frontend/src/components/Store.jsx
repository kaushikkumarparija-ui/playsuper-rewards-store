import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useEconomy, DISCOVERY_HERO_ID } from "@/context/EconomyContext";
import { CountingNumber } from "./CountingNumber";
import { RewardCard } from "./RewardCard";
import { RewardSheet } from "./RewardSheet";
import { RewardTrack } from "./RewardTrack";
import { GoalBar } from "./GoalBar";
import { PlayerNotes } from "./PlayerNotes";
import { ChevronLeft, Play, Zap, MapPin, Wallet, TimerReset, HelpCircle, X } from "lucide-react";
import { ExplainDot } from "./ExplainDot";
import { GAMES, GAME_BY_ID } from "@/context/EconomyContext";
import { TabIcon, GameIcon } from "./SkinIcons";

const TABS = [
  { id: "mall", label: "Mall" },
  { id: "giftcard", label: "Gift cards" },
  { id: "coupon", label: "Coupons" },
];

const SHELVES = [
  { id: "free", title: "Free with coins", subtitle: "Fully covered by your balance" },
  { id: "top", title: "Unlocked — top up", subtitle: "You have the coins, cash tops it up" },
  { id: "keep", title: "Keep playing", subtitle: "A few levels away" },
];

function classifyShelf(reward, isAffordable, cashDueFor) {
  if (!isAffordable(reward)) return "keep";
  // Priced through the coverage ceiling, not the authored cashPrice — so
  // tightening studio policy visibly moves items off the free shelf.
  if (cashDueFor(reward) === 0) return "free";
  return "top";
}

/* Focused hero view during the discovery replay ("revealed") */
function DiscoveryHero({ onOpen }) {
  const { state } = useEconomy();
  const hero = state.rewards.find((r) => r.id === DISCOVERY_HERO_ID);
  return (
    <motion.div
      className="tt-discovery-hero"
      data-testid="discovery-hero"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <div className="tt-discovery-hero-eyebrow">Your first reward</div>
      <div className="tt-discovery-hero-h1">Instant. On us.</div>
      <div className="tt-discovery-hero-sub">
        No payment. No address. Redeems the second you tap.
      </div>
      <div className="tt-discovery-hero-card" style={{ background: hero.color }}>
        <div className="tt-discovery-hero-brand">{hero.brand}</div>
        <div className="tt-discovery-hero-name">{hero.name}</div>
        <div className="tt-discovery-hero-worth">Worth ₹{hero.originalPrice}</div>
      </div>
      <ul className="tt-discovery-hero-bullets">
        <li><Zap size={13} /> Instant claim</li>
        <li><MapPin size={13} /> No address needed</li>
        <li><Wallet size={13} /> Zero cash, zero coins — on the house</li>
      </ul>
      <button
        className="tt-discovery-hero-cta"
        onClick={() => onOpen(hero)}
        data-testid="discovery-hero-claim-btn"
      >
        Claim — on us
      </button>
      <div className="tt-discovery-hero-fine">
        This one's the studio's welcome. Your {state.balance.toLocaleString("en-IN")}{" "}
        coins stay yours.
      </div>
    </motion.div>
  );
}

function ExpiryRibbon() {
  const { state } = useEconomy();
  // Synthetic expiry surface — the oldest ~40% of the balance ages out on the
  // full expiry window. Wires the studio's slider straight into player UI.
  const expiringCoins = Math.max(0, Math.round(state.balance * 0.4));
  const days = state.coinExpiryDays;
  if (expiringCoins <= 0) return null;
  const urgent = days <= 14;
  return (
    <div
      className={`tt-expiry-ribbon ${urgent ? "tt-expiry-urgent" : ""}`}
      data-testid="expiry-ribbon"
      data-urgent={urgent}
    >
      <TimerReset size={11} strokeWidth={2.2} />
      <span className="tt-expiry-amount">
        {expiringCoins.toLocaleString("en-IN")}
      </span>
      <span className="tt-expiry-coin">🪙</span>
      <span className="tt-expiry-copy">
        expire in <b>{days}</b> day{days === 1 ? "" : "s"}
      </span>
      <ExplainDot id="coin-expiry" />
    </div>
  );
}

/* Full store (default view) — track + shelves + demo replay button */
function FullStore({ onOpen }) {
  const { state, isAffordable, cashDueFor, dispatch } = useEconomy();
  const [tab, setTab] = useState("mall");

  const shelved = useMemo(() => {
    const byShelf = { free: [], top: [], keep: [] };
    for (const r of state.rewards) {
      if (r.type !== tab) continue;
      if (state.rarityFilter && r.rarity !== state.rarityFilter) continue;
      byShelf[classifyShelf(r, isAffordable, cashDueFor)].push(r);
    }
    for (const s of Object.keys(byShelf)) {
      byShelf[s].sort(
        (a, b) => state.rarityPrices[a.rarity] - state.rarityPrices[b.rarity]
      );
    }
    return byShelf;
    // cashDueFor must be a dependency: it closes over maxCoinCoverage, and
    // nothing else here changes when the studio moves a coverage slider. Without
    // it the shelves would not reclassify and items would stay on "Free with
    // coins" after policy said otherwise.
  }, [state.rewards, state.rarityPrices, state.rarityFilter, tab, isAffordable, cashDueFor]);

  return (
    <>
      <div className="tt-store-demo-row">
        <button
          className="tt-store-demo-btn"
          onClick={() => dispatch({ type: "REPLAY_FIRST_RUN" })}
          data-testid="watch-firstrun-btn"
        >
          <Play size={11} strokeWidth={2.4} fill="currentColor" />
          Watch first-run
        </button>
      </div>

      <RewardTrack />

      <div className="tt-store-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`tt-store-tab ${tab === t.id ? "tt-store-tab-active" : ""}`}
            onClick={() => setTab(t.id)}
            data-testid={`store-tab-${t.id}`}
          >
            <TabIcon id={t.id} active={tab === t.id} size={24} />
            <span className="tt-store-tab-label">{t.label}</span>
          </button>
        ))}
        <ExplainDot id="store-tabs" />
      </div>

      <LayoutGroup>
        <div className="tt-store-shelves">
          {SHELVES.map((shelf) => {
            const items = shelved[shelf.id];
            return (
              <section
                key={shelf.id}
                className="tt-shelf"
                data-testid={`shelf-${shelf.id}`}
                data-empty={items.length === 0}
              >
                <header className="tt-shelf-head">
                  <div className="tt-shelf-title">
                    <span className={`tt-shelf-dot tt-shelf-dot-${shelf.id}`} />
                    {shelf.title}
                    <span className="tt-shelf-count">{items.length}</span>
                    <ExplainDot id={`shelf-${shelf.id}`} />
                  </div>
                  <div className="tt-shelf-sub">{shelf.subtitle}</div>
                </header>

                {items.length === 0 ? (
                  <motion.div layout className="tt-shelf-empty">
                    Nothing here right now.
                  </motion.div>
                ) : (
                  <motion.div layout className="tt-shelf-grid">
                    {items.map((reward) => (
                      <RewardCard
                        key={reward.id}
                        reward={reward}
                        shelf={shelf.id}
                        onOpen={onOpen}
                      />
                    ))}
                  </motion.div>
                )}
              </section>
            );
          })}
        </div>
      </LayoutGroup>
    </>
  );
}

/* Wallet breakdown sheet — pooled coin, per-game contribution */
function WalletBreakdownSheet({ open, onClose }) {
  const { state } = useEconomy();
  const total = state.balance;
  const rows = GAMES.map((g) => ({
    ...g,
    coins: state.balances[g.id] || 0,
    pct: total > 0 ? (state.balances[g.id] || 0) / total : 0,
  }));

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="tt-sheet-backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            data-testid="wallet-backdrop"
          />
          <motion.div
            className="tt-sheet tt-wallet-sheet"
            data-testid="wallet-sheet"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="tt-sheet-drag-handle" aria-hidden />
            <button onClick={onClose} className="tt-sheet-close" data-testid="wallet-close-btn" aria-label="Close">
              <X size={16} />
            </button>
            <div className="tt-wallet-head">
              <div className="tt-wallet-eyebrow">Studio wallet · one coin, three games</div>
              <div className="tt-wallet-title">
                {total.toLocaleString("en-IN")} <span className="tt-wallet-coin">🪙</span>
                <span className="tt-wallet-title-sub">combined</span>
              </div>
            </div>
            <div className="tt-wallet-rows">
              {rows.map((r) => (
                <div key={r.id} className="tt-wallet-row" data-testid={`wallet-row-${r.id}`}>
                  <div className="tt-wallet-row-head">
                    <span
                      className={`tt-wallet-row-badge tt-wallet-badge-${r.id}`}
                      style={{ background: "transparent", width: 24, height: 24 }}
                    >
                      <GameIcon id={r.id} size={24} />
                    </span>
                    <span className="tt-wallet-row-name">{r.name}</span>
                    <motion.span
                      key={r.coins}
                      className="tt-wallet-row-coins"
                      initial={{ scale: 1.18, color: "var(--coin)" }}
                      animate={{ scale: 1, color: "inherit" }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {r.coins.toLocaleString("en-IN")} <span className="tt-wallet-coin-sm">🪙</span>
                    </motion.span>
                  </div>
                  <div className="tt-wallet-row-bar" aria-hidden>
                    <motion.div
                      className={`tt-wallet-row-fill tt-wallet-fill-${r.id}`}
                      initial={false}
                      animate={{ width: `${Math.round(r.pct * 100)}%` }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <div className="tt-wallet-row-share">{Math.round(r.pct * 100)}% of total</div>
                </div>
              ))}
              <div className="tt-wallet-row tt-wallet-row-total" data-testid="wallet-row-total">
                <div className="tt-wallet-row-head">
                  <span className="tt-wallet-row-name tt-wallet-total-label">Total</span>
                  <span className="tt-wallet-row-coins tt-wallet-total-coins">
                    {total.toLocaleString("en-IN")} <span className="tt-wallet-coin-sm">🪙</span>
                  </span>
                </div>
              </div>
            </div>
            <div className="tt-wallet-foot">
              Any reward in the store spends the combined pool. Coins earned in one game fund a reward eyed from another — that is the point of the multi-game wallet.
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* Store shell */
export function Store({ onContinuePlaying, onOpenStudio }) {
  const { state, dispatch } = useEconomy();
  const [openReward, setOpenReward] = useState(null);
  const [whyOpen, setWhyOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);

  const showingHeroOnly = state.discoveryPhase === "revealed";
  const preDiscovery =
    state.discoveryPhase === "gate" || state.discoveryPhase === "primed";

  return (
    <div className="tt-store" data-testid="store" data-phase={state.discoveryPhase}>
      <div className="tt-store-header">
        <button
          className="tt-store-back"
          data-testid="continue-playing-btn"
          onClick={() => {
            // Return to the Game view — the store is a WebView opening
            // over the game in the real product, so "Continue playing"
            // closes that WebView.
            const store = document.querySelector(".tt-store");
            if (store) store.scrollTo({ top: 0, behavior: "smooth" });
            if (onContinuePlaying) onContinuePlaying();
          }}
        >
          <ChevronLeft size={16} strokeWidth={2.2} />
          Continue playing
          <ExplainDot id="continue-playing" />
        </button>
        <button
          type="button"
          className="tt-store-balance tt-store-balance-btn"
          data-testid="coin-balance-pill"
          onClick={() => setWalletOpen(true)}
          aria-label="Open wallet breakdown"
        >
          <CountingNumber value={state.balance} />
          <span className="tt-store-balance-coin">🪙</span>
          <ExplainDot id="multi-game-wallet" />
        </button>
      </div>

      <WalletBreakdownSheet open={walletOpen} onClose={() => setWalletOpen(false)} />

      {!preDiscovery && !showingHeroOnly && <ExpiryRibbon />}

      <div className="tt-store-title">
        {preDiscovery ? (
          <>
            <div className="tt-store-title-line">Rewards market</div>
            <div className="tt-store-title-sub">
              You've been earning Gold coins. Serve an order to find out what
              they buy.
            </div>
          </>
        ) : showingHeroOnly ? (
          <>
            <div className="tt-store-title-line">Rewards market</div>
            <div className="tt-store-title-sub">
              Start with something small — on us.
            </div>
          </>
        ) : (
          <>
            <div className="tt-store-title-line">Rewards market</div>
            <div className="tt-store-title-sub">
              Sorted by what you can grab, not by category.
            </div>
          </>
        )}
      </div>

      {preDiscovery && (
        <div className="tt-store-teaser" data-testid="store-teaser">
          <div className="tt-store-teaser-dashed">
            <div className="tt-store-teaser-eyebrow">Playing the first-run demo</div>
            <div className="tt-store-teaser-copy">
              Serve an order to trigger the discovery card.
            </div>
            {/* Name where the exit is, and give a way out that does not
                require finding it. The demo gates the whole store, so it
                must never be a one-way door. */}
            <div className="tt-store-teaser-hint">
              The Serve button is on the <b>Game</b> tab, above.
            </div>
            <button
              type="button"
              className="tt-store-teaser-skip"
              data-testid="skip-first-run"
              onClick={() => dispatch({ type: "EXIT_FIRST_RUN" })}
            >
              Skip demo &rarr; back to the market
            </button>
          </div>
        </div>
      )}

      {showingHeroOnly && <DiscoveryHero onOpen={setOpenReward} />}
      {state.discoveryPhase === "done" && <FullStore onOpen={setOpenReward} />}

      {/* Mobile-only sticky bottom goal bar */}
      {state.discoveryPhase === "done" && <GoalBar />}

      {/* Mobile-only "WHY?" FAB — portalled to body so it's viewport-pinned */}
      {state.discoveryPhase === "done" && createPortal(
        <button
          className="tt-why-fab"
          onClick={() => setWhyOpen(true)}
          data-testid="why-fab"
          aria-label="Why this design?"
        >
          <HelpCircle size={14} strokeWidth={2.4} />
          WHY?
        </button>,
        document.body
      )}

      {createPortal(
        <AnimatePresence>
          {whyOpen && (
            <>
              <motion.div
                className="tt-sheet-backdrop tt-sheet-backdrop-portal"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setWhyOpen(false)}
                data-testid="why-backdrop"
              />
              <motion.div
                className="tt-sheet tt-why-sheet tt-sheet-portal"
                data-testid="why-sheet"
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            /* No drag-to-dismiss: framer-motion sets touch-action: pan-x on a
               drag="y" element, which blocks vertical touch scrolling of the
               sheet's own content — the checkout could not be scrolled on a
               phone. Close button and tap-outside remain. */
              >
                <div className="tt-sheet-drag-handle" aria-hidden />
                <div className="tt-why-sheet-inner">
                  {/* onOpenStudio was never passed here, so card 06's button
                      had onClick={undefined} and genuinely did nothing on
                      mobile. Close the sheet too — otherwise the mode would
                      change invisibly behind it. */}
                  <PlayerNotes
                    onOpenStudio={() => {
                      setWhyOpen(false);
                      onOpenStudio?.();
                    }}
                  />
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}

      <RewardSheet reward={openReward} onClose={() => setOpenReward(null)} />
    </div>
  );
}
