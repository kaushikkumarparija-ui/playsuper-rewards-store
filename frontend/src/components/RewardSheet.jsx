import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useEconomy, DISCOVERY_HERO_ID } from "@/context/EconomyContext";
import { RARITY_LABEL, RARITY_ORDER, RARITY_ACCENT_STORE } from "@/data/catalogue";
import { X, Check } from "lucide-react";

export function RewardSheet({ reward, onClose }) {
  const { state, dispatch, coinPriceFor, isAffordable } = useEconomy();
  const [redeemed, setRedeemed] = useState(false);

  const coinCost = reward ? coinPriceFor(reward) : 0;
  const affordable = reward ? isAffordable(reward) : false;
  const isOnTheHouse =
    reward && state.discoveryPhase === "revealed" && reward.id === DISCOVERY_HERO_ID;

  const nextGoal = useMemo(() => {
    if (!reward) return null;
    const idx = RARITY_ORDER.indexOf(reward.rarity);
    const next = RARITY_ORDER[idx + 1];
    if (!next) return null;
    const price = state.rarityPrices[next];
    const balanceAfter = state.balance - coinCost;
    const gap = price - balanceAfter;
    const levels = Math.max(1, Math.ceil(gap / state.coinsPerLevel));
    return { rarity: next, levels };
  }, [reward, state.rarityPrices, state.balance, coinCost, state.coinsPerLevel]);

  const doRedeem = () => {
    if (!reward || !affordable) return;
    dispatch({ type: "REDEEM", rewardId: reward.id });
    setRedeemed(true);
  };

  const close = () => {
    setRedeemed(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {reward && (
        <>
          <motion.div
            className="tt-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            data-testid="sheet-backdrop"
          />
          <motion.div
            className="tt-sheet"
            data-testid="reward-sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <button
              onClick={close}
              className="tt-sheet-close"
              data-testid="sheet-close-btn"
              aria-label="Close"
            >
              <X size={16} />
            </button>

            {!redeemed ? (
              <>
                <div
                  className="tt-sheet-hero"
                  style={{ background: reward.color }}
                >
                  <div className="tt-sheet-brand">{reward.brand}</div>
                  <div
                    className="tt-sheet-rarity-pill"
                    style={{ color: RARITY_ACCENT_STORE[reward.rarity] }}
                  >
                    {RARITY_LABEL[reward.rarity]}
                  </div>
                </div>
                <div className="tt-sheet-body">
                  <div className="tt-sheet-name">{reward.name}</div>
                  <div className="tt-sheet-blurb">{reward.blurb}</div>

                  <div className="tt-sheet-costgrid">
                    <div className="tt-sheet-costcell">
                      <div className="tt-sheet-costlabel">Coins</div>
                      <div className="tt-sheet-costvalue">
                        {isOnTheHouse ? (
                          <span style={{ color: "var(--s-mint)" }}>On us</span>
                        ) : (
                          `${coinCost.toLocaleString("en-IN")} 🪙`
                        )}
                      </div>
                    </div>
                    <div className="tt-sheet-costcell">
                      <div className="tt-sheet-costlabel">Cash due</div>
                      <div className="tt-sheet-costvalue">
                        {reward.cashPrice > 0
                          ? `₹${reward.cashPrice.toLocaleString("en-IN")}`
                          : "Free"}
                      </div>
                    </div>
                  </div>

                  <button
                    className={`tt-sheet-redeem ${affordable ? "" : "tt-sheet-redeem-disabled"}`}
                    onClick={doRedeem}
                    disabled={!affordable}
                    data-testid="sheet-redeem-btn"
                  >
                    {isOnTheHouse
                      ? "Claim — on us"
                      : affordable
                      ? reward.cashPrice > 0
                        ? `Pay ₹${reward.cashPrice.toLocaleString("en-IN")} + ${coinCost} coins`
                        : `Redeem for ${coinCost} coins`
                      : `Need ${(coinCost - state.balance).toLocaleString("en-IN")} more coins`}
                  </button>
                </div>
              </>
            ) : (
              <div
                className="tt-sheet-confirm"
                data-testid="sheet-confirm"
              >
                <div className="tt-sheet-confirm-tick">
                  <Check size={26} strokeWidth={2.4} />
                </div>
                <div className="tt-sheet-confirm-title">
                  Redeemed · {reward.brand}
                </div>
                <div className="tt-sheet-confirm-blurb">
                  We'll drop the details in your in-game inbox.
                </div>

                {nextGoal && (
                  <div
                    className="tt-sheet-nextgoal"
                    data-testid="sheet-nextgoal"
                  >
                    <span className="tt-sheet-nextgoal-levels">
                      {nextGoal.levels}
                    </span>
                    <span> levels → </span>
                    <span
                      style={{ color: RARITY_ACCENT_STORE[nextGoal.rarity] }}
                    >
                      {RARITY_LABEL[nextGoal.rarity]}
                    </span>
                    <span> unlocked</span>
                  </div>
                )}

                <button
                  className="tt-sheet-redeem"
                  onClick={close}
                  data-testid="sheet-continue-btn"
                >
                  Keep playing
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
