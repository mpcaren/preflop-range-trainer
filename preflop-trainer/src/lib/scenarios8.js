import { RANKS, SUITS, cardSortKey, handClass } from './poker.js'

// 8-max 100bb no-rake ranges extracted from GTO Wizard screenshots.
// File format: "# key: value" headers, then "<hand> <weight> <raise> <call> <fold>"
// per hand class. weight = how often the hand reaches this decision node.

const rawFiles = import.meta.glob('../ranges8/**/*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
})

export const POSITIONS8 = ['UTG', 'UTG1', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB']
export const DISPLAY8 = { UTG1: 'UTG+1' }

export const GROUPS8 = {
  rfi: 'Open raises (RFI)',
  vsOpen: 'Facing an open',
  vs3bet: 'Facing a 3-bet',
  vs4bet: 'Facing a 4-bet',
}

const BLINDS = { SB: 0.5, BB: 1 }
const STACK = 100

function parseSpot(text) {
  const meta = {}
  const hands = {}
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t) continue
    if (t.startsWith('#')) {
      const m = t.match(/^#\s*(\w+):\s*(.+)$/)
      if (m) meta[m[1]] = m[2].trim()
      continue
    }
    const [label, w, raise, call, fold] = t.split(/\s+/)
    hands[label] = {
      w: parseFloat(w),
      raise: parseFloat(raise),
      call: parseFloat(call),
      fold: parseFloat(fold),
    }
  }
  return { meta, hands }
}

function combosOf(label) {
  if (label.length === 2) return 6
  return label.endsWith('s') ? 4 : 12
}

export const SCENARIOS8 = Object.entries(rawFiles).map(([path, text]) => {
  const { meta, hands } = parseSpot(text)
  const cat = meta.cat
  const hero = meta.hero
  const villain = meta.villain || null
  const open = meta.open ? parseFloat(meta.open) : null
  const threeBet = meta.threeBet ? parseFloat(meta.threeBet) : null
  const fourBet = meta.fourBet ? parseFloat(meta.fourBet) : null
  const raiseTo = parseFloat(meta.heroRaiseTo)
  // cumulative distribution for dealing hands weighted by node weight
  const cum = []
  let total = 0
  for (const [label, v] of Object.entries(hands)) {
    if (v.w <= 0) continue
    total += v.w * combosOf(label)
    cum.push([total, label])
  }
  return {
    id: path.split('/').pop().replace('.txt', ''),
    group: cat,
    hero,
    villain,
    open,
    threeBet,
    fourBet,
    raiseTo,
    hands,
    cum,
    cumTotal: total,
  }
})

// Deal a specific 2-card combo belonging to a hand-class label.
function dealFromClass(label) {
  const r1 = label[0]
  const r2 = label[1]
  if (r1 === r2) {
    const i = Math.floor(Math.random() * 4)
    let j = Math.floor(Math.random() * 3)
    if (j >= i) j += 1
    return [r1 + SUITS[i], r2 + SUITS[j]]
  }
  if (label[2] === 's') {
    const s = SUITS[Math.floor(Math.random() * 4)]
    return [r1 + s, r2 + s]
  }
  const i = Math.floor(Math.random() * 4)
  let j = Math.floor(Math.random() * 3)
  if (j >= i) j += 1
  return [r1 + SUITS[i], r2 + SUITS[j]]
}

function round1(x) {
  return Math.round(x * 10) / 10
}

function name8(pos) {
  return DISPLAY8[pos] || pos
}

export function buildQuestion8(enabledGroups) {
  const pool = SCENARIOS8.filter((s) => enabledGroups[s.group] && s.cumTotal > 0)
  return buildQuestion8For(pool[Math.floor(Math.random() * pool.length)])
}

export function buildQuestion8For(scenario) {
  // For RFI / vs-open every hand is possible; for deeper nodes deal weighted
  // by how often the hand reaches the node.
  const roll = Math.random() * scenario.cumTotal
  let label = scenario.cum[scenario.cum.length - 1][1]
  for (const [c, l] of scenario.cum) {
    if (roll < c) {
      label = l
      break
    }
  }
  const [card1, card2] = dealFromClass(label)
  const cards = cardSortKey(card1) >= cardSortKey(card2) ? [card1, card2] : [card2, card1]
  const v = scenario.hands[label]
  const freqs = { raise: v.raise, call: v.call, fold: v.fold }

  // Committed chips per seat at hero's decision point.
  const committed = {}
  for (const pos of POSITIONS8) committed[pos] = pos === 'SB' ? BLINDS.SB : pos === 'BB' ? BLINDS.BB : 0
  let villainTotal = 0
  let heroCommitted = committed[scenario.hero] || 0

  if (scenario.group === 'vsOpen') {
    committed[scenario.villain] = scenario.open
    villainTotal = scenario.open
  } else if (scenario.group === 'vs3bet') {
    committed[scenario.hero] = scenario.open
    committed[scenario.villain] = scenario.threeBet
    heroCommitted = scenario.open
    villainTotal = scenario.threeBet
  } else if (scenario.group === 'vs4bet') {
    committed[scenario.hero] = scenario.threeBet
    committed[scenario.villain] = scenario.fourBet
    heroCommitted = scenario.threeBet
    villainTotal = scenario.fourBet
  }

  const heroIdx = POSITIONS8.indexOf(scenario.hero)
  const seats = POSITIONS8.map((pos) => {
    let status = 'waiting'
    if (pos === scenario.hero) status = 'hero'
    else if (pos === scenario.villain) status = 'raised'
    else if (scenario.group === 'vs3bet' || scenario.group === 'vs4bet') status = 'folded'
    else if (POSITIONS8.indexOf(pos) < heroIdx) status = 'folded'
    return { pos, committed: committed[pos], stack: STACK - committed[pos], status }
  })

  const pot = round1(seats.reduce((sum, s) => sum + s.committed, 0))
  const toCall = villainTotal > 0 ? round1(villainTotal - heroCommitted) : null

  let description
  let raiseLabel
  const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1))
  if (scenario.group === 'rfi') {
    description = `Folded to you in the ${name8(scenario.hero)}.`
    raiseLabel = `Raise to ${fmt(scenario.raiseTo)} BB`
  } else if (scenario.group === 'vsOpen') {
    description = `${name8(scenario.villain)} raises to ${fmt(scenario.open)} BB. You are in the ${name8(scenario.hero)}.`
    raiseLabel = `3-Bet to ${fmt(scenario.raiseTo)} BB`
  } else if (scenario.group === 'vs3bet') {
    description = `You open to ${fmt(scenario.open)} BB from ${name8(scenario.hero)}. ${name8(scenario.villain)} 3-bets to ${fmt(scenario.threeBet)} BB. Back to you.`
    raiseLabel = `4-Bet to ${fmt(scenario.raiseTo)} BB`
  } else {
    description = `${name8(scenario.villain)} opens to ${fmt(scenario.open)} BB, you 3-bet to ${fmt(scenario.threeBet)} BB from ${name8(scenario.hero)}. ${name8(scenario.villain)} 4-bets to ${fmt(scenario.fourBet)} BB. Back to you.`
    raiseLabel = `5-Bet to ${fmt(scenario.raiseTo)} BB`
  }
  const callLabel =
    toCall !== null && toCall > 0
      ? `Call ${fmt(toCall)} BB`
      : scenario.hero === 'SB' && scenario.group === 'rfi'
        ? 'Limp 0.5 BB'
        : 'Call'

  return {
    mode: '8max',
    positions: POSITIONS8,
    displayName: name8,
    scenario,
    cards,
    handLabel: handClass(cards[0], cards[1]),
    freqs,
    seats,
    pot,
    toCall,
    description,
    raiseLabel,
    callLabel,
    grid: scenario.hands,
  }
}
