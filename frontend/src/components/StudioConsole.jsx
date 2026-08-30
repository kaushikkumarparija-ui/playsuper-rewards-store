import { useMemo } from "react";
import { Slider } from "@/components/ui/slider";
import { useEconomy } from "@/context/EconomyContext";
import { RARITY_ORDER, RARITY_LABEL, RARITY_ACCENT_CONSOLE } from "@/data/catalogue";
import {
  Activity, Coins, TrendingDown, ShieldAlert, RefreshCw, Palette, Layers,
} from "lucide-react";
import { ExplainDot } from "./ExplainDot";

const SKINS = [
  { id: "playsuper", name: "PlaySuper", note: "Light purple SaaS default" },
  { id: "carromclub", name: "Carrom Club", note: "Board-game classic — maps to CallBreak & World of Carrom" },
  { id: "sugarrush", name: "Sugar Rush", note: "Bright casual-puzzle" },
  { id: "neotiffin", name: "Neo-Tiffin", note: "Cyberpunk — stress-test" },
];

function guardrailState(avgPrice) {
  if (avgPrice < 250) return "red";
  if (avgPrice < 350) return "amber";
  return "green";
}
// 1-decimal float so the guardrail transitions smoothly as sliders drag,
// rather than jumping in whole percentage points.
function iapCannibalisation(avgPrice) {
  const raw = Math.max(0, (500 - avgPrice) / 500);
  return Math.round(raw * 60 * 10) / 10;
}
// Offset multiplier is 0.15: at default rarity prices (gross ~4.5%) this
// flips the guardrail from red → amber → green somewhere between rate=30
// and rate=40, which is the visible middle of the 0–60 slider.
function cashbackOffset(rate) {
  return Math.round(rate * 0.15 * 10) / 10;
}

export function StudioConsole() {
  const { state, dispatch } = useEconomy();

  const derived = useMemo(() => {
    const rarityValues = RARITY_ORDER.map((r) => state.rarityPrices[r]);
    const avgPrice = rarityValues.reduce((a, b) => a + b, 0) / rarityValues.length;
    const dau = 42000;
    const ordersPerDauPerDay = 6.8;
    // Ceiling per DAU is min(natural earnings, daily cap) — the cap is what
    // turns emission from an unbounded faucet into a bounded liability.
    const naturalPerDauPerDay = ordersPerDauPerDay * state.coinsPerLevel;
    const cappedPerDauPerDay = Math.min(naturalPerDauPerDay, state.dailyEarnCap);
    const coinsEmittedPerDay = Math.round(
      dau * cappedPerDauPerDay * state.conversionRate * 1.4
    );
    const coinsSpentPerDay = Math.round(
      coinsEmittedPerDay * (0.62 - (avgPrice - 400) / 4000)
    );
    const sinkPct = Math.max(
      0,
      Math.min(100, Math.round((coinsSpentPerDay / coinsEmittedPerDay) * 100))
    );
    const brandFundedValuePerDay = Math.round(
      state.rewards
        .filter((r) => r.funder === "emerging")
        .reduce((s, r) => s + r.originalPrice, 0) *
        12 *
        (400 / avgPrice)
    );
    const iapGross = iapCannibalisation(avgPrice);
    const iapOffset = cashbackOffset(state.cashbackRatePer100);
    const iapNet = Math.round((iapGross - iapOffset) * 10) / 10;

    // Ladder integrity check — thanks to the clamp this should always be "ok".
    const ladderStrict = RARITY_ORDER.every((r, i) => {
      if (i === 0) return true;
      return state.rarityPrices[r] > state.rarityPrices[RARITY_ORDER[i - 1]];
    });

    return {
      avgPrice,
      coinsEmittedPerDay,
      sinkPct,
      brandFundedValuePerDay,
      iap: iapNet,
      iapGross,
      iapNet,
      iapOffset,
      ladderStrict,
    };
  }, [state.rarityPrices, state.coinsPerLevel, state.conversionRate, state.rewards, state.cashbackRatePer100, state.dailyEarnCap]);

  const guardrail = guardrailState(derived.avgPrice);

  // Prescriptive helpers: state the current value, then the exact change
  // that would fix it, with the actual computed threshold.
  const roundToStep = (v, step) => Math.ceil(v / step) * step;

  // Rate at which cashback fully offsets gross (net = 0).
  const rateToNeutral = derived.iapGross > 0
    ? Math.min(60, roundToStep(derived.iapGross / 0.15, 5))
    : 0;
  const rateReachableByCashback = derived.iapGross <= 60 * 0.15; // gross ≤ 9

  // Rarity price prescriptions — how much to raise Legendary to hit avg ≥ 350.
  const otherRarities =
    state.rarityPrices.common + state.rarityPrices.rare + state.rarityPrices.epic;
  const legendaryForGreen = Math.max(
    state.rarityPrices.epic + 40, // respects clamp
    4 * 350 - otherRarities
  );
  const legendaryForAmber = Math.max(
    state.rarityPrices.epic + 40,
    4 * 250 - otherRarities
  );

  // Epic price prescription to bring sink flow back into the 40–80% band.
  const currentEpic = state.rarityPrices.epic;
  const targetSinkAvg = 480; // maps to sinkPct ≈ 60 (middle of green)
  const epicDelta = Math.round(4 * (targetSinkAvg - derived.avgPrice));
  const targetEpic = Math.max(
    state.rarityPrices.rare + 40,
    Math.min(state.rarityPrices.legendary - 40, currentEpic + epicDelta)
  );

  // Ladder-inverted diagnosis — which tier is out of order.
  const invertedPair = (() => {
    for (let i = 1; i < RARITY_ORDER.length; i++) {
      const prev = state.rarityPrices[RARITY_ORDER[i - 1]];
      const curr = state.rarityPrices[RARITY_ORDER[i]];
      if (curr <= prev)
        return { higher: RARITY_LABEL[RARITY_ORDER[i]], lower: RARITY_LABEL[RARITY_ORDER[i - 1]], lowerPrice: prev };
    }
    return null;
  })();

  const guardrails = [
    {
      id: "iap-canni",
      label: "IAP cannibalisation",
      value:
        derived.iapNet <= 0
          ? `net +${Math.abs(derived.iapNet).toFixed(1)}%`
          : `gross \u2212${derived.iapGross.toFixed(1)}% / net \u2212${derived.iapNet.toFixed(1)}%`,
      hint:
        derived.iapNet <= 0
          ? `Gross \u2212${derived.iapGross.toFixed(1)}% offset by ${derived.iapOffset.toFixed(1)} pts cashback. Store is driving IAP.`
          : rateReachableByCashback
          ? `\u2212${derived.iapNet.toFixed(1)}% net \u00b7 raise cashback to ${rateToNeutral} coins per \u20b9100 to reach neutral.`
          : `\u2212${derived.iapNet.toFixed(1)}% net \u00b7 max cashback won't cover it. Raise Legendary above \u20b9${legendaryForGreen} to shrink gross.`,
      status:
        derived.iapNet <= 0 ? "green" : derived.iapNet <= 3 ? "amber" : "red",
    },
    {
      id: "avg-rarity",
      label: "Average rarity coin price",
      value: Math.round(derived.avgPrice).toString(),
      hint:
        guardrail === "green"
          ? `\u20b9${Math.round(derived.avgPrice)} avg \u00b7 balanced against the coin firehose.`
          : guardrail === "amber"
          ? `\u20b9${Math.round(derived.avgPrice)} avg \u00b7 raise Legendary to \u20b9${legendaryForGreen} to clear the \u20b9350 line.`
          : `\u20b9${Math.round(derived.avgPrice)} avg \u00b7 below the \u20b9250 floor. Raise Legendary to \u20b9${legendaryForAmber} to lift it.`,
      status: guardrail,
    },
    {
      id: "sink-flow",
      label: "Coin sink flow",
      value: `${derived.sinkPct}%`,
      hint:
        derived.sinkPct > 40 && derived.sinkPct < 80
          ? `${derived.sinkPct}% \u00b7 healthy drain \u2014 coins move, players spend.`
          : derived.sinkPct <= 40
          ? `${derived.sinkPct}% \u00b7 below the 40% floor. Drop Epic to \u2248\u20b9${targetEpic} coins to lift the drain.`
          : `${derived.sinkPct}% \u00b7 above the 80% ceiling. Raise Epic to \u2248\u20b9${targetEpic} coins to slow it.`,
      status: derived.sinkPct > 40 && derived.sinkPct < 80 ? "green" : "amber",
    },
    {
      id: "ladder-integrity",
      label: "Rarity ladder integrity",
      value: derived.ladderStrict ? "OK" : "Inverted",
      hint: derived.ladderStrict
        ? "Common < Rare < Epic < Legendary. Ladder is monotonic \u2014 sliders are clamped so studios cannot accidentally break their own economy."
        : invertedPair
        ? `${invertedPair.higher} is priced at or below ${invertedPair.lower} (\u20b9${invertedPair.lowerPrice}). Raise ${invertedPair.higher} above ${invertedPair.lower} to restore the ladder.`
        : "A higher rarity is priced below a lower one. Fix before shipping.",
      status: derived.ladderStrict ? "green" : "red",
    },
  ];

  // Clamped slider bounds — matches the reducer's clamp, so the UI never
  // permits an out-of-range motion in the first place.
  const MIN_GAP = 40;
  const sliderBoundsFor = (r) => {
    const idx = RARITY_ORDER.indexOf(r);
    const lower = idx > 0 ? state.rarityPrices[RARITY_ORDER[idx - 1]] + MIN_GAP : 40;
    const upper = idx < 3 ? state.rarityPrices[RARITY_ORDER[idx + 1]] - MIN_GAP : 1600;
    return { min: lower, max: upper };
  };

  return (
    <aside className="tt-console" data-testid="studio-console">
      <div className="tt-console-topbar">
        <div>
          <div className="tt-console-eyebrow">Studio · Economy console</div>
          <div className="tt-console-h1">Tiffin Tycoon / Rewards</div>
        </div>
        <div className="tt-console-topbar-right">
          <button
            className="tt-console-replay"
            onClick={() => dispatch({ type: "REPLAY_FIRST_RUN" })}
            data-testid="replay-first-run-btn"
            title="Rewind to the first-time-player state"
          >
            <RefreshCw size={12} strokeWidth={2.2} />
            Replay first-run
          </button>
          <div className="tt-console-live">
            <span className="tt-console-live-dot" /> LIVE
          </div>
        </div>
      </div>

      <div className="tt-console-metrics" data-testid="console-metrics">
        <MetricCard icon={<Coins size={14} />} label="Coins emitted / day"
          value={derived.coinsEmittedPerDay.toLocaleString("en-IN")} />
        <MetricCard icon={<Activity size={14} />} label="Coin sink"
          value={`${derived.sinkPct}%`} explainId="coin-sink" />
        <MetricCard icon={<ShieldAlert size={14} />} label="Brand-funded value / day"
          value={`₹${derived.brandFundedValuePerDay.toLocaleString("en-IN")}`} />
        <MetricCard icon={<TrendingDown size={14} />} label="IAP vs holdout"
          value={derived.iapNet <= 0
            ? `+${Math.abs(derived.iapNet).toFixed(1)}%`
            : `-${derived.iapNet.toFixed(1)}%`}
          explainId="iap-guardrail"
          status={derived.iapNet <= 0 ? "green" : derived.iapNet <= 3 ? "amber" : "red"} />
      </div>

      {/* Game skin selector — proves the store is a theming system, not one screen. */}
      <div className="tt-console-section-head">
        <div className="tt-console-section-eyebrow">
          Game skin
          <ExplainDot id="skin-switcher" />
        </div>
        <div className="tt-console-section-title">One store, many worlds</div>
        <div className="tt-console-section-sub">
          Swaps only design tokens on the phone — palette and type. Layout,
          logic, copy and economy stay identical. This is what makes the
          store a plugin, not a screen.
        </div>
      </div>
      <div className="tt-console-skins" data-testid="skin-selector">
        {SKINS.map((s) => {
          const active = state.gameSkin === s.id;
          return (
            <button
              key={s.id}
              className={`tt-skin-btn ${active ? "tt-skin-btn-active" : ""}`}
              onClick={() => dispatch({ type: "SET_GAME_SKIN", skin: s.id })}
              data-testid={`skin-${s.id}`}
              data-active={active}
            >
              <div className={`tt-skin-swatch tt-skin-swatch-${s.id}`} />
              <div className="tt-skin-name">
                <Palette size={11} strokeWidth={2.2} />
                {s.name}
              </div>
              <div className="tt-skin-note">{s.note}</div>
            </button>
          );
        })}
      </div>

      {/* Monetary policy */}
      <div className="tt-console-section-head">
        <div className="tt-console-section-eyebrow">Monetary policy</div>
        <div className="tt-console-section-title">The dials that price the coin</div>
        <div className="tt-console-section-sub">
          You are effectively running a central bank for your own currency.
          Sliders are clamped so the rarity ladder cannot invert.
        </div>
      </div>

      <div className="tt-console-panels">
        <section className="tt-console-panel">
          <div className="tt-console-panel-title">
            Rarity coin prices
            <ExplainDot id="rarity-sliders" />
          </div>
          <div className="tt-console-panel-sub">
            Intrinsic override — the coin toll on every card of that tier.
            Clamped to keep Common &lt; Rare &lt; Epic &lt; Legendary.
          </div>

          <div className="tt-console-rarity-grid">
            {RARITY_ORDER.map((r) => {
              const { min, max } = sliderBoundsFor(r);
              return (
                <div key={r} className="tt-rarity-row" data-testid={`rarity-row-${r}`}>
                  <div className="tt-rarity-label">
                    <span className="tt-rarity-swatch"
                      style={{ background: RARITY_ACCENT_CONSOLE[r] }} />
                    {RARITY_LABEL[r]}
                  </div>
                  <div className="tt-rarity-slider">
                    <Slider
                      value={[state.rarityPrices[r]]}
                      min={min}
                      max={max}
                      step={10}
                      onValueChange={(v) =>
                        dispatch({ type: "SET_RARITY_PRICE", rarity: r, value: v[0] })
                      }
                      data-testid={`rarity-slider-${r}`}
                    />
                  </div>
                  <div className="tt-rarity-value" data-testid={`rarity-value-${r}`}>
                    {state.rarityPrices[r]} <span>🪙</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="tt-console-panel">
          <div className="tt-console-panel-title">
            Max coin coverage
            <ExplainDot id="coin-coverage" />
          </div>
          <div className="tt-console-panel-sub">
            The ceiling on how much of a reward's retail value coins may fund.
            Pull a tier down and cash rises on every card in it — items can drop
            off the free shelf entirely. Trial-tier sits at 100% because emerging
            brands fund those outright.
          </div>

          <div className="tt-console-rarity-grid">
            {RARITY_ORDER.map((r) => (
              <div key={r} className="tt-rarity-row" data-testid={`coverage-row-${r}`}>
                <div className="tt-rarity-label">
                  <span className="tt-rarity-swatch"
                    style={{ background: RARITY_ACCENT_CONSOLE[r] }} />
                  {RARITY_LABEL[r]}
                </div>
                <div className="tt-rarity-slider">
                  <Slider
                    value={[state.maxCoinCoverage[r]]}
                    min={0}
                    max={100}
                    step={5}
                    onValueChange={(v) =>
                      dispatch({ type: "SET_COVERAGE", rarity: r, value: v[0] })
                    }
                    data-testid={`coverage-slider-${r}`}
                  />
                </div>
                <div className="tt-rarity-value" data-testid={`coverage-value-${r}`}>
                  {state.maxCoinCoverage[r]}<span>%</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="tt-console-panel">
          <div className="tt-console-panel-title">Emission & expiry</div>
          <div className="tt-console-panel-sub">
            How fast coins enter the system, and how long they stick around.
            The expiry window shows up as urgency in the player's wallet.
          </div>

          <SliderRow testId="conversion-slider"
            label="Conversion rate (game → coins)"
            explainId="conversion-rate"
            value={state.conversionRate}
            min={0.05} max={0.5} step={0.01}
            format={(v) => v.toFixed(2)}
            onChange={(v) => dispatch({ type: "SET_CONVERSION", value: v })} />
          <SliderRow testId="coins-per-level-slider"
            label="Coins emitted per level"
            value={state.coinsPerLevel}
            min={10} max={200} step={5}
            format={(v) => `${v}`}
            onChange={(v) => dispatch({ type: "SET_COINS_PER_LEVEL", value: v })} />
          <SliderRow testId="expiry-slider"
            label="Coin expiry window"
            value={state.coinExpiryDays}
            min={7} max={180} step={1}
            format={(v) => `${v} days`}
            onChange={(v) => dispatch({ type: "SET_EXPIRY", value: v })} />
          <SliderRow testId="cashback-slider"
            label="Cashback rate"
            explainId="cashback-rate"
            value={state.cashbackRatePer100}
            min={0} max={60} step={5}
            format={(v) => `${v} coins per ₹100`}
            onChange={(v) => dispatch({ type: "SET_CASHBACK", value: v })} />
          <SliderRow testId="daily-cap-slider"
            label="Daily earn cap"
            value={state.dailyEarnCap}
            min={100} max={2000} step={50}
            format={(v) => `${v.toLocaleString("en-IN")} 🪙 / day`}
            onChange={(v) => dispatch({ type: "SET_DAILY_CAP", value: v })} />
        </section>
      </div>

      {/* Guardrails */}
      <div className="tt-console-section-head">
        <div className="tt-console-section-eyebrow">Guardrails</div>
        <div className="tt-console-section-title">Where policy starts to bite</div>
        <div className="tt-console-section-sub">
          Green means the model is stable. Red means coins are displacing paid gems, or the ladder is broken.
        </div>
      </div>

      <div className="tt-console-guardrails" data-testid="guardrails">
        {guardrails.map((g) => (
          <div
            key={g.id}
            className={`tt-guardrail tt-guardrail-${g.status}`}
            data-testid={`guardrail-${g.id}`}
            data-status={g.status}
          >
            <div className="tt-guardrail-status">
              <span className={`tt-guardrail-pip tt-guardrail-pip-${g.status}`} />
              {g.status.toUpperCase()}
            </div>
            <div className="tt-guardrail-label">{g.label}</div>
            <div className="tt-guardrail-value">{g.value}</div>
            <div className="tt-guardrail-hint">{g.hint}</div>
          </div>
        ))}
      </div>
    </aside>
  );
}

function MetricCard({ icon, label, value, status, explainId }) {
  return (
    <div className={`tt-metric ${status ? `tt-metric-${status}` : ""}`}
      data-testid={`metric-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
      <div className="tt-metric-label">
        <span className="tt-metric-icon">{icon}</span>
        {label}
        {explainId && <ExplainDot id={explainId} />}
      </div>
      <div className="tt-metric-value">{value}</div>
    </div>
  );
}

function SliderRow({ label, value, min, max, step, format, onChange, testId, explainId }) {
  return (
    <div className="tt-slider-row" data-testid={testId}>
      <div className="tt-slider-label">
        {label}
        {explainId && <ExplainDot id={explainId} />}
      </div>
      <div className="tt-slider-slider">
        <Slider value={[value]} min={min} max={max} step={step}
          onValueChange={(v) => onChange(v[0])} />
      </div>
      <div className="tt-slider-value">{format(value)}</div>
    </div>
  );
}
