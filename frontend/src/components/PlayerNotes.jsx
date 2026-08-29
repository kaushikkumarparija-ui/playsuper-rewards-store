import { useEconomy } from "@/context/EconomyContext";
import { ArrowRight } from "lucide-react";

const NOTES = [
  {
    tag: "01 · Order",
    title: "Sorted by what you can afford, not by category.",
    body:
      "A game store's customer has a balance that grows by playing. Affordability is the only sort that reflects that. Categories are an e-commerce reflex.",
  },
  {
    tag: "02 · Unit",
    title: "The gap is measured in levels, not coins.",
    body:
      "Levels are the unit the player controls. 'You need 250 more coins' is a number; '5 levels' is a plan.",
  },
  {
    tag: "03 · Mechanic",
    title: "Coins are a toll, not a slider.",
    body:
      "Crossing a threshold is game-native. A drag-to-discount slider is a checkout control imported from the web.",
  },
  {
    tag: "04 · Engine",
    title: "\u2018Can't afford it\u2019 is the engine.",
    body:
      "In e-commerce this screen loses the sale. Here it is the reason the player comes back tomorrow.",
  },
  {
    tag: "05 · Exit",
    title: "The exit sets the next goal.",
    body:
      "Every path returns to the game carrying an objective. An e-commerce store ends the session with a purchase; this one starts the next session with a goal.",
  },
];

export function PlayerNotes({ onOpenStudio }) {
  const { state } = useEconomy();
  return (
    <aside className="tt-notes" data-testid="player-notes">
      <div className="tt-notes-eyebrow">Player mode</div>
      <h1 className="tt-notes-h1">
        A store that
        <span className="tt-notes-h1-accent"> reshuffles</span> as you play.
      </h1>
      <p className="tt-notes-lede">
        A tiffin-service simulation, wrapped in a rewards store that reshuffles
        as you play. Every card on the phone is driven by one economy object.
        The list below is why each of the boring-looking choices is deliberate.
      </p>

      <div className="tt-notes-list">
        {NOTES.map((n) => (
          <article key={n.title} className="tt-note-card" data-testid={`note-${n.tag.split(" ")[0]}`}>
            <div className="tt-note-tag">{n.tag}</div>
            <div className="tt-note-title">{n.title}</div>
            <div className="tt-note-body">{n.body}</div>
          </article>
        ))}

        {/* Sixth card: pointer to studio */}
        <button
          type="button"
          className="tt-note-card tt-note-card-cta"
          data-testid="note-studio-cta"
          onClick={onOpenStudio}
        >
          <div className="tt-note-tag">06 · Frame</div>
          <div className="tt-note-title">
            The studio is a central bank.
            <ArrowRight size={16} strokeWidth={2.4} className="tt-note-arrow" />
          </div>
          <div className="tt-note-body">
            Coins are a currency it issues, prices, and expires. Switch to
            Studio mode and try the sliders — the store on the left changes
            live.
          </div>
        </button>
      </div>

      <div className="tt-notes-stats">
        <div className="tt-notes-stat">
          <div className="tt-notes-stat-label">Balance</div>
          <div className="tt-notes-stat-value">
            {state.balance.toLocaleString("en-IN")} 🪙
          </div>
        </div>
        <div className="tt-notes-stat">
          <div className="tt-notes-stat-label">Level</div>
          <div className="tt-notes-stat-value">{state.level}</div>
        </div>
        <div className="tt-notes-stat">
          <div className="tt-notes-stat-label">Redeemed</div>
          <div className="tt-notes-stat-value">{state.redemptions.length}</div>
        </div>
        <div className="tt-notes-stat">
          <div className="tt-notes-stat-label">Skin</div>
          <div className="tt-notes-stat-value tt-notes-stat-small">
            {state.gameSkin}
          </div>
        </div>
      </div>
    </aside>
  );
}
