// A layout is a list of decks. Each deck has rows, and each row lists seat numbers
// from left to right, with null for a gap such as the aisle.
const TEMPLATES = {
  '2+2': { pattern: [1, 1, 0, 1, 1], decks: ['Seats'] },
  '2+1': { pattern: [1, 1, 0, 1], decks: ['Seats'] },
  sleeper: { pattern: [1, 0, 1, 1], decks: ['Lower deck', 'Upper deck'] },
};

const buildLayout = (template, seats) => {
  const { pattern, decks } = TEMPLATES[template];
  const perDeck = Math.ceil(seats / decks.length);
  let next = 1;
  return {
    template,
    decks: decks.map((name, index) => {
      const last = Math.min(seats, perDeck * (index + 1));
      const rows = [];
      while (next <= last) rows.push(pattern.map((isSeat) => (isSeat && next <= last ? next++ : null)));
      return { name, rows };
    }),
  };
};

const seatsIn = (decks) => decks.flatMap((deck) => deck.rows.flat()).filter((seat) => seat !== null);

// A custom layout must hold every seat from 1 to the seat count exactly once.
const isComplete = (decks, seats) => {
  const found = seatsIn(decks).sort((a, b) => a - b);
  return found.length === seats && found.every((seat, index) => seat === index + 1);
};

module.exports = { TEMPLATES: Object.keys(TEMPLATES), buildLayout, isComplete };
