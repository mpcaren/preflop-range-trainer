// Card / combo utilities.
// Range files key combos as e.g. "AcKd", "Th9h", "2h2c" — the higher card first,
// ranked by rank then by suit in the order s > h > d > c.

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A']
export const SUITS = ['c', 'd', 'h', 's']

export const SUIT_SYMBOL = { c: '♣', d: '♦', h: '♥', s: '♠' }

export function rankValue(rank) {
  return RANKS.indexOf(rank)
}

export function suitValue(suit) {
  return SUITS.indexOf(suit)
}

// A card is a 2-char string like "As" or "7d".
export function cardSortKey(card) {
  return rankValue(card[0]) * 4 + suitValue(card[1])
}

// Canonical combo key used by the range files: higher card first.
export function comboKey(cardA, cardB) {
  const [hi, lo] = cardSortKey(cardA) >= cardSortKey(cardB) ? [cardA, cardB] : [cardB, cardA]
  return hi + lo
}

// Human-readable hand class like "AKs", "T9o", "77".
export function handClass(cardA, cardB) {
  const [hi, lo] = cardSortKey(cardA) >= cardSortKey(cardB) ? [cardA, cardB] : [cardB, cardA]
  if (hi[0] === lo[0]) return hi[0] + lo[0]
  return hi[0] + lo[0] + (hi[1] === lo[1] ? 's' : 'o')
}

export function dealRandomCombo() {
  const deck = []
  for (const r of RANKS) for (const s of SUITS) deck.push(r + s)
  const i = Math.floor(Math.random() * 52)
  let j = Math.floor(Math.random() * 51)
  if (j >= i) j += 1
  const a = deck[i]
  const b = deck[j]
  return cardSortKey(a) >= cardSortKey(b) ? [a, b] : [b, a]
}
