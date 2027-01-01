// Draws the seats the way they are in the bus. `layout.decks[].rows` holds seat numbers, or null
// for a gap such as the aisle.
const LOOKS = {
  free: 'border-control bg-surface text-ink hover:border-accent hover:bg-accent-soft',
  chosen: 'border-accent bg-accent text-white',
  held: 'cursor-not-allowed border-dashed border-warn bg-warn-soft text-warn',
  booked: 'cursor-not-allowed border-transparent bg-line text-muted line-through',
  closed: 'cursor-not-allowed border-line bg-canvas text-muted opacity-60',
};

const WORDS = {
  free: 'available', chosen: 'chosen by you', held: 'held by someone else', booked: 'booked', closed: 'not for sale',
};

const Legend = () => (
  <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
    {[['free', 'Available'], ['chosen', 'Your choice'], ['held', 'On hold'], ['booked', 'Booked'], ['closed', 'Not for sale']].map(([state, label]) => (
      <li key={state} className="flex items-center gap-2">
        <span aria-hidden="true" className={`h-5 w-5 rounded-md border-2 ${LOOKS[state]}`} />
        {label}
      </li>
    ))}
  </ul>
);

const SeatMap = ({ layout, takenSeats, heldSeats, disabledSeats, chosen, onToggle, readOnly = false }) => {
  const stateOf = (seat) => {
    if (chosen.includes(seat)) return 'chosen';
    if (heldSeats.includes(seat)) return 'held';
    if (takenSeats.includes(seat)) return 'booked';
    return disabledSeats.includes(seat) ? 'closed' : 'free';
  };

  return (
    <div className="space-y-5">
      {!readOnly && <Legend />}
      <div className="flex flex-wrap justify-center gap-6">
        {layout.decks.map((deck) => (
          <fieldset key={deck.name} className="rounded-3xl border-2 border-line bg-canvas p-4 pt-3">
            <legend className="px-2 text-sm font-semibold text-muted">{deck.name}</legend>
            <p className="mb-3 border-b border-dashed border-line pb-2 text-right text-xs text-muted">Front, driver</p>
            <div className="space-y-2">
              {deck.rows.map((row, rowIndex) => (
                <div key={rowIndex} className="flex justify-center gap-2">
                  {row.map((seat, index) => {
                    if (seat === null) {
                      // An empty place in a column with seats is as wide as a seat. Only the aisle is narrow.
                      const isAisle = deck.rows.every((other) => (other[index] ?? null) === null);
                      return <span key={`gap-${index}`} aria-hidden="true" className={isAisle ? 'w-5 sm:w-7' : 'w-11'} />;
                    }
                    const state = stateOf(seat);
                    return (
                      <button
                        key={seat}
                        type="button"
                        aria-pressed={state === 'chosen'}
                        aria-label={`Seat ${seat}, ${WORDS[state]}`}
                        disabled={readOnly || !['free', 'chosen'].includes(state)}
                        onClick={() => onToggle(seat)}
                        className={`h-11 w-11 rounded-lg rounded-b-2xl border-2 text-sm font-semibold tabular-nums transition-colors ${LOOKS[state]}`}
                      >
                        {seat}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </div>
  );
};

export default SeatMap;
