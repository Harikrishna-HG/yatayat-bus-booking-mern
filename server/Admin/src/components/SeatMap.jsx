// Draws the seats the way they are in the bus. decks: [{ name, rows }], with null for a gap.
const LOOKS = {
  free: 'border-control bg-surface text-ink',
  held: 'border-dashed border-warn bg-warn-soft text-warn',
  booked: 'border-brand bg-brand text-white',
  boarded: 'border-accent bg-accent text-white',
  closed: 'border-line bg-line text-muted line-through',
};

export const SeatLegend = ({ items }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
    {items.map(([look, label]) => (
      <li key={look} className="flex items-center gap-2">
        <span aria-hidden="true" className={`h-5 w-5 rounded-md border-2 ${LOOKS[look]}`} />
        {label}
      </li>
    ))}
  </ul>
);

// stateOf(seat) returns { look, title }. With onToggle the seats are buttons.
const SeatMap = ({ decks, stateOf, onToggle }) => (
  <div className="flex flex-wrap justify-center gap-6">
    {decks.map((deck) => (
      <fieldset key={deck.name} className="rounded-3xl border-2 border-line bg-canvas p-4 pt-3">
        <legend className="px-2 text-sm font-semibold text-muted">{deck.name}</legend>
        <p className="mb-3 border-b border-dashed border-line pb-2 text-right text-xs text-muted">Front, driver</p>
        <div className="space-y-2">
          {deck.rows.map((row, rowIndex) => (
            <div key={rowIndex} className="flex justify-center gap-2">
              {row.map((seat, index) => {
                if (seat === null) {
                  const isAisle = deck.rows.every((other) => (other[index] ?? null) === null);
                  return <span key={`gap-${index}`} aria-hidden="true" className={isAisle ? 'w-5' : 'w-11'} />;
                }
                const { look, title } = stateOf(seat);
                const className = `flex h-11 w-11 items-center justify-center rounded-lg rounded-b-2xl border-2 text-sm font-semibold tabular-nums ${LOOKS[look]}`;
                const key = `${seat}-${index}`;
                return onToggle
                  ? <button key={key} type="button" aria-pressed={look === 'closed'} aria-label={`Seat ${seat}, ${title}`} onClick={() => onToggle(seat)} className={className}>{seat}</button>
                  : <span key={key} title={title} className={className}>{seat}<span className="sr-only">, {title}</span></span>;
              })}
            </div>
          ))}
        </div>
      </fieldset>
    ))}
  </div>
);

export default SeatMap;
