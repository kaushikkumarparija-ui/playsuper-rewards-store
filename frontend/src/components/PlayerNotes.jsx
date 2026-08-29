import { useEconomy } from "@/context/EconomyContext";

const NOTES = [
  {
    tag: "Why this works",
    title: "One economy, two audiences.",
    body: "The player sees rewards. The studio sees dials. Both are looking at the same numbers — nothing here is decorative.",
  },
  {
    tag: "The spine",
    title: "Sort by affordability, not category.",
    body: "The store is organised around what you can actually get right now. Categories are secondary. This is the biggest shift from a normal e-commerce grid.",
  },
  {
    tag: "The catalogue",
    title: "Emerging brands seed the top of the funnel.",
    body: "Common and Rare tiers are free with coins and funded by challenger brands looking for trial. Legendary tiers pair coins with cash on names players recognise.",
  },
  {
    tag: "Try it",
    title: "Tap 'Serve order' five times.",
    body: "At least one card should visibly slide from 'Keep playing' up into 'Unlocked — top up'. That transition is the whole demo.",
  },
];

export function PlayerNotes() {
  const { state } = useEconomy();
  return (
    <aside className="tt-notes" data-testid="player-notes">
      <div className="tt-notes-eyebrow">Player mode</div>
      <h1 className="tt-notes-h1">
        A store that
        <span className="tt-notes-h1-accent"> reshuffles</span> as you play.
      </h1>
      <p className="tt-notes-lede">
        Tiffin Tycoon's rewards market. Every card you see on the phone is
        driven by one economy object. Flip the toggle at the top to see the
        studio side.
      </p>

      <div className="tt-notes-list">
        {NOTES.map((n) => (
          <article key={n.title} className="tt-note-card">
            <div className="tt-note-tag">{n.tag}</div>
            <div className="tt-note-title">{n.title}</div>
            <div className="tt-note-body">{n.body}</div>
          </article>
        ))}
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
          <div className="tt-notes-stat-value">
            {state.redemptions.length}
          </div>
        </div>
      </div>
    </aside>
  );
}
