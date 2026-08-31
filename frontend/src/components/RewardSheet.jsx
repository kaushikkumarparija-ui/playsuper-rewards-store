import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { createPortal } from "react-dom";
import { useEconomy, DISCOVERY_HERO_ID, GAME_BY_ID } from "@/context/EconomyContext";
import { RARITY_LABEL, RARITY_ORDER, RARITY_ACCENT_STORE } from "@/data/catalogue";
import {
  X, Check, ChevronRight, MapPin, Smartphone, CreditCard,
  Copy, Truck, Loader2, ShieldCheck,
} from "lucide-react";
import { ExplainDot } from "./ExplainDot";

// Mock voucher code generator for digital rewards.
function makeVoucherCode(brandSlug) {
  const rand = () =>
    Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[^A-Z0-9]/g, "X");
  return `${brandSlug.slice(0, 2).toUpperCase()}-${rand()}-${rand()}`;
}

function deliveryEta() {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function RewardSheet({ reward, onClose }) {
  const { state, dispatch, coinPriceFor, isAffordable, levelsToCoins,
          cashDueFor, coverageFor, coverageCapFor } = useEconomy();

  // step: detail → checkout → processing → confirmed
  const [step, setStep] = useState("detail");
  const [voucherCode, setVoucherCode] = useState(null);
  const [copied, setCopied] = useState(false);

  // Depend on the id alone, not the reward object: the sheet should reset when
  // a DIFFERENT reward opens, not every time the reward object is re-created by
  // an unrelated state change (which would wipe checkout progress mid-flow).
  const rewardId = reward?.id;
  useEffect(() => {
    if (!rewardId) return;
    setStep("detail");
    setVoucherCode(null);
    setCopied(false);
  }, [rewardId]);

  const coinCost = reward ? coinPriceFor(reward) : 0;
  const affordable = reward ? isAffordable(reward) : false;
  const isPhysical = reward?.type === "mall";
  const isOnTheHouse =
    reward && state.discoveryPhase === "revealed" && reward.id === DISCOVERY_HERO_ID;
  const cashDue = isOnTheHouse ? 0 : reward ? cashDueFor(reward) : 0;
  const savings = reward ? Math.max(0, reward.originalPrice - cashDue) : 0;
  // How much of retail the coins end up funding, after the studio's ceiling.
  const coverage = reward ? coverageFor(reward) : 0;
  const coverageCap = reward ? coverageCapFor(reward) : 100;
  // Purchase-earn: cash paid at checkout grants bonus coins back.
  const cashbackCoins = Math.round((cashDue / 100) * state.cashbackRatePer100);

  const nextGoal = useMemo(() => {
    if (!reward) return null;
    const idx = RARITY_ORDER.indexOf(reward.rarity);
    const next = RARITY_ORDER[idx + 1];
    if (!next) return null;
    const price = state.rarityPrices[next];
    // Balance after this transaction.
    const balanceAfter = state.balance - (isOnTheHouse ? 0 : coinCost);
    const gap = price - balanceAfter;
    const levels = Math.max(1, Math.ceil(gap / state.coinsPerLevel));
    return { rarity: next, levels };
  }, [reward, state.rarityPrices, state.balance, coinCost, state.coinsPerLevel, isOnTheHouse]);

  const goToCheckout = () => setStep("checkout");

  const doPay = () => {
    if (!affordable) return;
    setStep("processing");
    // Fast — this is an in-game checkout, speed IS the point.
    setTimeout(() => {
      dispatch({ type: "REDEEM", rewardId: reward.id });
      if (!isPhysical) setVoucherCode(makeVoucherCode(reward.brand));
      setStep("confirmed");
      // The debit is felt during processing. The cashback ticks the pill UP
      // shortly after the confirmation lands — that upward motion is what
      // turns "you'll earn coins back" from copy into muscle memory.
      if (cashbackCoins > 0) {
        setTimeout(() => dispatch({ type: "APPLY_CASHBACK" }), 450);
      }
    }, 900);
  };

  const close = () => {
    setStep("detail");
    onClose();
  };

  const copyVoucher = async () => {
    if (!voucherCode) return;
    try {
      await navigator.clipboard.writeText(voucherCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  };

  // Portalled to <body>, the same way the goal bar is. Inside the phone
  // wrapper the sheet is position:fixed but still resolves against an
  // ancestor containing block, so on mobile it laid out ~2700px down the
  // page and tapping a product jumped to the bottom. As a direct child of
  // body it pins to the viewport, which is what a bottom sheet must do.
  return createPortal(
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
            data-step={step}
            /* Fade rather than slide. Inside a portal AnimatePresence did not
               reliably run the enter animation, which left a y:100% transform
               stranding the sheet a full screen-height below the viewport.
               Opacity cannot strand it: worst case it appears instantly, in
               the right place. Correctness over the nicer transition. */
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            /* No drag-to-dismiss: framer-motion sets touch-action: pan-x on a
               drag="y" element, which blocks vertical touch scrolling of the
               sheet's own content — the checkout could not be scrolled on a
               phone. Close button and tap-outside remain. */
          >
            <div className="tt-sheet-drag-handle" aria-hidden />
            <button
              onClick={close}
              className="tt-sheet-close"
              data-testid="sheet-close-btn"
              aria-label="Close"
            >
              <X size={16} />
            </button>

            {/* --------------------------------- STEP: DETAIL --------------------------------- */}
            {step === "detail" && (
              <>
                <div className="tt-sheet-hero" style={{ background: reward.color }}>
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
                          <span className="tt-sheet-on-us">On us</span>
                        ) : (
                          <>
                            {coinCost.toLocaleString("en-IN")}{" "}
                            <span className="tt-sheet-coinicon">🪙</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="tt-sheet-costcell">
                      <div className="tt-sheet-costlabel">Cash due</div>
                      <div className="tt-sheet-costvalue">
                        {cashDue > 0 ? `₹${cashDue.toLocaleString("en-IN")}` : "Free"}
                      </div>
                    </div>
                  </div>

                  <button
                    className={`tt-sheet-cta ${affordable ? "" : "tt-sheet-cta-disabled"}`}
                    onClick={goToCheckout}
                    disabled={!affordable}
                    data-testid="sheet-checkout-btn"
                  >
                    {isOnTheHouse
                      ? "Claim — on us"
                      : affordable
                      ? cashDue > 0
                        ? `Continue to checkout · ₹${cashDue.toLocaleString("en-IN")}`
                        : "Continue to checkout"
                      : `Need ${(coinCost - state.balance).toLocaleString("en-IN")} more coins`}
                    <ChevronRight size={16} />
                  </button>
                  <div className="tt-sheet-fine">
                    <ShieldCheck size={11} />
                    In-game checkout · about 3 taps from here to done.
                  </div>
                </div>
              </>
            )}

            {/* --------------------------------- STEP: CHECKOUT --------------------------------- */}
            {step === "checkout" && (
              <div className="tt-sheet-checkout" data-testid="sheet-checkout">
                <div className="tt-sheet-checkout-head">
                  <div className="tt-sheet-checkout-eyebrow">Checkout · {reward.brand}</div>
                  <div className="tt-sheet-checkout-title">{reward.name}</div>
                </div>

                {/* Line items */}
                <div className="tt-sheet-lines">
                  <div className="tt-sheet-line">
                    <span className="tt-sheet-line-label">Reward value</span>
                    <span className="tt-sheet-line-value">
                      ₹{reward.originalPrice.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="tt-sheet-line">
                    <span className="tt-sheet-line-label">Coins applied</span>
                    <span className="tt-sheet-line-value tt-sheet-line-coin">
                      {isOnTheHouse ? "On us" : `− ${coinCost.toLocaleString("en-IN")} 🪙`}
                    </span>
                  </div>
                  {/* Who actually funds this, and how far coins are allowed to go.
                      A coin is a liability; the ceiling is what bounds it. */}
                  <div className="tt-sheet-coverage" data-testid="coverage-line">
                    <span className="tt-sheet-coverage-bar" aria-hidden="true">
                      <span style={{ width: `${coverage}%` }} />
                    </span>
                    <span className="tt-sheet-coverage-copy">
                      Coins cover <b>{coverage}%</b> of this reward
                      {coverage >= 100
                        ? ` — funded outright by ${reward.brand}`
                        : ` · ceiling ${coverageCap}% for ${reward.rarity}`}
                    </span>
                    <ExplainDot id="coin-coverage" />
                  </div>
                  {savings > 0 && (
                    <div className="tt-sheet-line">
                      <span className="tt-sheet-line-label">You save</span>
                      <span className="tt-sheet-line-value tt-sheet-savings">
                        ₹{savings.toLocaleString("en-IN")}
                      </span>
                    </div>
                  )}
                  <div className="tt-sheet-line tt-sheet-line-total">
                    <span className="tt-sheet-line-label">Cash due</span>
                    <span className="tt-sheet-line-value">
                      {cashDue > 0 ? `₹${cashDue.toLocaleString("en-IN")}` : "Free"}
                    </span>
                  </div>
                  {cashbackCoins > 0 && (
                    <div className="tt-sheet-line tt-sheet-line-cashback" data-testid="sheet-cashback-line">
                      <span className="tt-sheet-line-label">Earns you back</span>
                      <span className="tt-sheet-line-value tt-sheet-line-coin tt-sheet-cashback-value">
                        + {cashbackCoins.toLocaleString("en-IN")} 🪙
                      </span>
                    </div>
                  )}
                </div>

                {/* Address — only for physical items */}
                {isPhysical && (
                  <div className="tt-sheet-block" data-testid="sheet-address-block">
                    <div className="tt-sheet-block-head">
                      <MapPin size={12} />
                      Deliver to
                      <button className="tt-sheet-block-edit">Change</button>
                    </div>
                    <div className="tt-sheet-block-body">
                      <div className="tt-sheet-address-name">
                        {state.savedAddress.name}
                      </div>
                      <div className="tt-sheet-address-line">
                        {state.savedAddress.line1}
                      </div>
                      <div className="tt-sheet-address-line">
                        {state.savedAddress.line2}
                      </div>
                      <div className="tt-sheet-address-line tt-sheet-address-phone">
                        {state.savedAddress.phone}
                      </div>
                    </div>
                  </div>
                )}

                {/* Payment method — only when cash is due */}
                {cashDue > 0 && (
                  <div className="tt-sheet-block" data-testid="sheet-payment-block">
                    <div className="tt-sheet-block-head">
                      <Smartphone size={12} />
                      Payment method
                    </div>
                    <div className="tt-sheet-methods">
                      <label className="tt-sheet-method tt-sheet-method-active">
                        <input type="radio" name="pm" defaultChecked readOnly />
                        <span className="tt-sheet-method-title">UPI</span>
                        <span className="tt-sheet-method-sub">{state.savedUpi}</span>
                      </label>
                      <label className="tt-sheet-method">
                        <input type="radio" name="pm" readOnly />
                        <CreditCard size={13} className="tt-sheet-method-ico" />
                        <span className="tt-sheet-method-title">Card</span>
                        <span className="tt-sheet-method-sub">•••• 4429</span>
                      </label>
                    </div>
                  </div>
                )}

                <button
                  className="tt-sheet-cta tt-sheet-cta-pay"
                  onClick={doPay}
                  data-testid="sheet-pay-btn"
                >
                  {cashDue > 0
                    ? `Pay ₹${cashDue.toLocaleString("en-IN")} via UPI`
                    : "Confirm claim"}
                </button>
                <div className="tt-sheet-fine">
                  <ShieldCheck size={11} />
                  {isPhysical
                    ? "Shipping covered by the studio. No hidden fees."
                    : "Delivered instantly. No account creation, no email."}
                </div>
              </div>
            )}

            {/* --------------------------------- STEP: PROCESSING --------------------------------- */}
            {step === "processing" && (
              <div className="tt-sheet-processing" data-testid="sheet-processing">
                <Loader2 size={26} className="tt-spin" />
                <div className="tt-sheet-processing-line">
                  {cashDue > 0 ? "Charging UPI…" : "Issuing your reward…"}
                </div>
                <div className="tt-sheet-processing-sub">
                  Secure checkout · PlaySuper rails
                </div>
              </div>
            )}

            {/* --------------------------------- STEP: CONFIRMED --------------------------------- */}
            {step === "confirmed" && (
              <div className="tt-sheet-confirm" data-testid="sheet-confirm">
                <div className="tt-sheet-confirm-tick">
                  <Check size={26} strokeWidth={2.4} />
                </div>
                <div className="tt-sheet-confirm-title">
                  Confirmed · {reward.brand}
                </div>
                <div className="tt-sheet-confirm-blurb">{reward.name}</div>

                {(() => {
                  const last = state.redemptions[state.redemptions.length - 1];
                  if (!last || !last.paymentSplit || last.coinCost <= 0) return null;
                  const parts = Object.entries(last.paymentSplit)
                    .filter(([, n]) => n > 0)
                    .map(([gid, n]) => `${n} ${GAME_BY_ID[gid]?.name || gid}`);
                  if (parts.length === 0) return null;
                  return (
                    <div className="tt-sheet-split" data-testid="sheet-split">
                      <div className="tt-sheet-split-line">
                        Paid with <b>{last.coinCost.toLocaleString("en-IN")} coins</b> — {parts.join(", ")}
                      </div>
                    </div>
                  );
                })()}

                {(() => {
                  const last = state.redemptions[state.redemptions.length - 1];
                  if (!last || !last.cashback || last.cashback <= 0) return null;
                  const game = GAME_BY_ID[last.cashbackGame]?.name || "";
                  return (
                    <div className="tt-sheet-earnback" data-testid="sheet-earnback">
                      <span className="tt-sheet-earnback-icon">🪙</span>
                      <span className="tt-sheet-earnback-body">
                        <b>+{last.cashback.toLocaleString("en-IN")} coins</b> earned back
                        {game && <span className="tt-sheet-earnback-game"> → {game} wallet</span>}
                      </span>
                    </div>
                  );
                })()}

                {isPhysical ? (
                  <div className="tt-sheet-eta" data-testid="sheet-eta">
                    <Truck size={13} />
                    Delivered by <b>{deliveryEta()}</b>
                    <div className="tt-sheet-eta-sub">
                      To {state.savedAddress.line1.split(",")[0]}
                    </div>
                  </div>
                ) : (
                  <div className="tt-sheet-voucher" data-testid="sheet-voucher">
                    <div className="tt-sheet-voucher-label">Voucher code</div>
                    <div className="tt-sheet-voucher-code-row">
                      <span className="tt-sheet-voucher-code">
                        {voucherCode || "—"}
                      </span>
                      <button
                        className="tt-sheet-voucher-copy"
                        onClick={copyVoucher}
                        data-testid="voucher-copy-btn"
                      >
                        <Copy size={12} />
                        {copied ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <div className="tt-sheet-voucher-hint">
                      Applied to your account · valid 30 days
                    </div>
                  </div>
                )}

                {nextGoal && (
                  <div className="tt-sheet-nextgoal" data-testid="sheet-nextgoal">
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
                  className="tt-sheet-cta"
                  onClick={close}
                  data-testid="sheet-continue-btn"
                >
                  Back to game
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
