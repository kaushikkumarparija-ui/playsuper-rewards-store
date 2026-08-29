import { useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useEconomy, DISCOVERY_HERO_ID } from "@/context/EconomyContext";
import { CountingNumber } from "./CountingNumber";
import { RewardCard } from "./RewardCard";
import { RewardSheet } from "./RewardSheet";
import { RewardTrack } from "./RewardTrack";
import { ChevronLeft, Zap, MapPin, Wallet } from "lucide-react";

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

function classifyShelf(reward, isAffordable) {
  if (!isAffordable(reward)) return "keep";
  if (reward.cashPrice === 0) return "free";
  return "top";
}

/* ------------------------------------------------------------------
   The "revealed" phase focused view. Shows only the hero reward with
   heavy visual weight, no tabs, no track, no shelves. This is the
   discovery moment — proof through experience.
   ------------------------------------------------------------------ */
function DiscoveryHero({ onOpen }) {
  const { state, coinPriceFor } = useEconomy();
  const hero = state.rewards.find((r) => r.id === DISCOVERY_HERO_ID);
  const coinCost = coinPriceFor(hero);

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
        <div className="tt-discovery-hero-worth">
          Worth ₹{hero.originalPrice}
        </div>
      </div>

      <ul className="tt-discovery-hero-bullets">
        <li>
          <Zap size={13} /> Instant claim
        </li>
        <li>
          <MapPin size={13} /> No address needed
        </li>
        <li>
          <Wallet size={13} /> Zero cash, zero coins — on the house
        </li>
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
        coins stay yours — keep serving orders to unlock bigger rewards.
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------
   Full store view — track (hero) + shelves beneath it.
   ------------------------------------------------------------------ */
function FullStore({ onOpen }) {
  const { state, isAffordable, dispatch } = useEconomy();
  const [tab, setTab] = useState("mall");

  const shelved = useMemo(() => {
    const byShelf = { free: [], top: [], keep: [] };
    for (const r of state.rewards) {
      if (r.type !== tab) continue;
      if (state.rarityFilter && r.rarity !== state.rarityFilter) continue;
      byShelf[classifyShelf(r, isAffordable)].push(r);
    }
    for (const s of Object.keys(byShelf)) {
      byShelf[s].sort(
        (a, b) => state.rarityPrices[a.rarity] - state.rarityPrices[b.rarity]
      );
    }
    return byShelf;
  }, [state.rewards, state.rarityPrices, state.rarityFilter, tab, isAffordable]);

  return (
    <>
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
            {t.label}
          </button>
        ))}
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

/* ------------------------------------------------------------------
   Store shell — chooses which of the phases above to render.
   ------------------------------------------------------------------ */
export function Store() {
  const { state } = useEconomy();
  const [openReward, setOpenReward] = useState(null);

  const showingHeroOnly = state.discoveryPhase === "revealed";
  const preDiscovery =
    state.discoveryPhase === "gate" || state.discoveryPhase === "primed";

  return (
    <div className="tt-store" data-testid="store" data-phase={state.discoveryPhase}>
      <div className="tt-store-header">
        <button className="tt-store-back" data-testid="continue-playing-btn">
          <ChevronLeft size={16} strokeWidth={2.2} />
          Continue playing
        </button>
        <div className="tt-store-balance" data-testid="coin-balance-pill">
          <CountingNumber value={state.balance} />
          <span className="tt-store-balance-coin">🪙</span>
        </div>
      </div>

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
            <div className="tt-store-teaser-eyebrow">Locked</div>
            <div className="tt-store-teaser-copy">
              Real rewards from real brands unlock here.
            </div>
          </div>
        </div>
      )}

      {showingHeroOnly && <DiscoveryHero onOpen={setOpenReward} />}

      {state.discoveryPhase === "done" && <FullStore onOpen={setOpenReward} />}

      <RewardSheet reward={openReward} onClose={() => setOpenReward(null)} />
    </div>
  );
}
