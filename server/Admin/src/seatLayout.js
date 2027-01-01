// A preview of what the server builds in utils/seat-layout.js. The server decides.
const TEMPLATES = {
  '2+2': { pattern: [1, 1, 0, 1, 1], decks: ['Seats'] },
  '2+1': { pattern: [1, 1, 0, 1], decks: ['Seats'] },
  sleeper: { pattern: [1, 0, 1, 1], decks: ['Lower deck', 'Upper deck'] },
};

export const buildDecks = (template, seats) => {
  const { pattern, decks } = TEMPLATES[template];
  const perDeck = Math.ceil(seats / decks.length);
  let next = 1;
  return decks.map((name, index) => {
    const last = Math.min(seats, perDeck * (index + 1));
    const rows = [];
    while (next <= last) rows.push(pattern.map((isSeat) => (isSeat && next <= last ? next++ : null)));
    return { name, rows };
  });
};

// A custom layout as text: one line per row, a dash for a gap, an empty line before the upper deck.
export const decksToText = (decks) =>
  decks.map(({ rows }) => rows.map((row) => row.map((seat) => seat ?? '-').join(' ')).join('\n')).join('\n\n');

export const textToDecks = (text) => {
  const parts = text.trim().split(/\n\s*\n/).map((part) => part.split('\n').map((line) => line.trim()).filter(Boolean)).filter((rows) => rows.length);
  return parts.map((rows, index) => ({
    name: parts.length === 1 ? 'Seats' : index === 0 ? 'Lower deck' : 'Upper deck',
    rows: rows.map((row) => row.split(/\s+/).map((value) => (/^\d+$/.test(value) ? Number(value) : null))),
  }));
};
