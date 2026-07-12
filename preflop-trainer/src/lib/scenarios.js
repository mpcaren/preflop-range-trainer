import { RANKS, SUITS, comboKey, dealRandomCombo } from './poker.js'

// ---- Range file loading -----------------------------------------------------

const rawFiles = import.meta.glob('../ranges/*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
})

function parseRange(text) {
  const map = {}
  for (const entry of text.split(',')) {
    const [key, val] = entry.split(':')
    if (!key || val === undefined) continue
    map[key.trim()] = parseFloat(val)
  }
  return map
}

const ranges = {}
for (const [path, text] of Object.entries(rawFiles)) {
  const name = path.split('/').pop().replace('.txt', '')
  ranges[name] = parseRange(text)
}

// ---- Table / position config ------------------------------------------------

// Seats in order of preflop action. Files call the lojack "UTG".
export const POSITIONS = ['LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB']
const FILE_POS = { LJ: 'UTG', HJ: 'HJ', CO: 'CO', BTN: 'BTN', SB: 'SB', BB: 'BB' }

export const STARTING_STACK = 100 // big blinds, 100BB cash game
export const BLINDS = { SB: 0.5, BB: 1 }

// Open-raise size in BB by opener position.
export const OPEN_SIZE = { LJ: 2, HJ: 2, CO: 2.2, BTN: 2.5, SB: 3 }

// 3-bet size as a multiple of the open, by the 3-bettor's position.
function threeBetSize(heroPos, openSize) {
  if (heroPos === 'BB') return round1(openSize * 5.5)
  if (heroPos === 'SB') return round1(openSize * 4.5)
  return round1(openSize * 3) // in position
}

function round1(x) {
  return Math.round(x * 10) / 10
}

// ---- Scenario definitions ---------------------------------------------------

export const GROUPS = {
  rfi: 'Open raises (RFI)',
  bb: 'BB defense',
  sb: 'SB vs open',
  ip: 'In-position vs open',
}

function makeScenarios() {
  const list = []

  // Unopened pots: folded to hero.
  for (const hero of ['LJ', 'HJ', 'CO', 'BTN', 'SB']) {
    list.push({
      id: `rfi-${hero}`,
      group: 'rfi',
      hero,
      villain: null,
      raiseRange: ranges[`${FILE_POS[hero]}-UOPFR`],
      callRange: null,
      openSize: null,
      raiseTo: OPEN_SIZE[hero],
    })
  }

  // BB defending vs an open: has both a 3-bet range and a calling range.
  for (const villain of ['LJ', 'HJ', 'CO', 'BTN', 'SB']) {
    list.push({
      id: `bb-vs-${villain}`,
      group: 'bb',
      hero: 'BB',
      villain,
      raiseRange: ranges[`BBv${FILE_POS[villain]}-3bet`],
      callRange: ranges[`BBv${FILE_POS[villain]}call`],
      openSize: OPEN_SIZE[villain],
      raiseTo: threeBetSize('BB', OPEN_SIZE[villain]),
    })
  }

  // SB vs an open: 3-bet or fold.
  for (const villain of ['LJ', 'HJ', 'CO', 'BTN']) {
    list.push({
      id: `sb-vs-${villain}`,
      group: 'sb',
      hero: 'SB',
      villain,
      raiseRange: ranges[`SBv${FILE_POS[villain]}-3bet`],
      callRange: null,
      openSize: OPEN_SIZE[villain],
      raiseTo: threeBetSize('SB', OPEN_SIZE[villain]),
    })
  }

  // In position facing an open: 3-bet or fold.
  const ipPairs = [
    ['HJ', 'LJ'],
    ['CO', 'LJ'], ['CO', 'HJ'],
    ['BTN', 'LJ'], ['BTN', 'HJ'], ['BTN', 'CO'],
  ]
  for (const [hero, villain] of ipPairs) {
    list.push({
      id: `ip-${hero}-vs-${villain}`,
      group: 'ip',
      hero,
      villain,
      raiseRange: ranges[`${FILE_POS[hero]}v${FILE_POS[villain]}-3bet`],
      callRange: null,
      openSize: OPEN_SIZE[villain],
      raiseTo: threeBetSize(hero, OPEN_SIZE[villain]),
    })
  }

  return list
}

export const SCENARIOS = makeScenarios()

// ---- Question generation ----------------------------------------------------

function committed(pos, scenario) {
  // How many BB this seat has put in the pot so far.
  let amt = 0
  if (pos === 'SB') amt = BLINDS.SB
  if (pos === 'BB') amt = BLINDS.BB
  if (scenario.villain === pos) amt = scenario.openSize
  if (pos === 'SB' && scenario.villain === 'SB') amt = scenario.openSize
  return amt
}

// Aggregate a 6-max scenario's per-combo ranges into hand-class frequencies
// for the range chart (average across the class's combos).
const gridCache = new Map()

function combosForClass(label) {
  const r1 = label[0]
  const r2 = label[1]
  const out = []
  if (r1 === r2) {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < i; j++) out.push(comboKey(r1 + SUITS[i], r2 + SUITS[j]))
  } else if (label[2] === 's') {
    for (const s of SUITS) out.push(comboKey(r1 + s, r2 + s))
  } else {
    for (const s1 of SUITS)
      for (const s2 of SUITS) if (s1 !== s2) out.push(comboKey(r1 + s1, r2 + s2))
  }
  return out
}

function classGrid(scenario) {
  if (gridCache.has(scenario.id)) return gridCache.get(scenario.id)
  const desc = [...RANKS].reverse()
  const grid = {}
  for (let r = 0; r < 13; r++) {
    for (let c = 0; c < 13; c++) {
      const label =
        r === c ? desc[r] + desc[c] : r < c ? desc[r] + desc[c] + 's' : desc[c] + desc[r] + 'o'
      const combos = combosForClass(label)
      let raise = 0
      let call = 0
      for (const key of combos) {
        raise += scenario.raiseRange[key] ?? 0
        if (scenario.callRange) call += scenario.callRange[key] ?? 0
      }
      raise /= combos.length
      call /= combos.length
      grid[label] = { w: 1, raise, call, fold: Math.max(0, 1 - raise - call) }
    }
  }
  gridCache.set(scenario.id, grid)
  return grid
}

export function buildQuestion(enabledGroups) {
  const pool = SCENARIOS.filter((s) => enabledGroups[s.group])
  return buildQuestionFor(pool[Math.floor(Math.random() * pool.length)])
}

export function buildQuestionFor(scenario) {
  const [card1, card2] = dealRandomCombo()
  const key = comboKey(card1, card2)

  const raiseFreq = scenario.raiseRange[key] ?? 0
  const callFreq = scenario.callRange ? scenario.callRange[key] ?? 0 : 0
  const foldFreq = Math.max(0, 1 - raiseFreq - callFreq)

  const heroCommitted = committed(scenario.hero, scenario)
  const seats = POSITIONS.map((pos) => {
    const c = committed(pos, scenario)
    let status = 'waiting'
    const heroIdx = POSITIONS.indexOf(scenario.hero)
    const posIdx = POSITIONS.indexOf(pos)
    if (pos === scenario.hero) status = 'hero'
    else if (pos === scenario.villain) status = 'raised'
    else if (posIdx < heroIdx) status = 'folded'
    return { pos, committed: c, stack: STARTING_STACK - c, status }
  })

  const pot = seats.reduce((sum, s) => sum + s.committed, 0)
  const toCall = scenario.openSize ? round1(scenario.openSize - heroCommitted) : null

  const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1))
  const description = scenario.villain
    ? `${scenario.villain} raises to ${fmt(scenario.openSize)} BB.${scenario.hero === 'BB' ? '' : ' Folded to you.'} You are in the ${scenario.hero}.`
    : `Folded to you in the ${scenario.hero}.`
  const raiseLabel = scenario.villain
    ? `3-Bet to ${fmt(scenario.raiseTo)} BB`
    : `Raise to ${fmt(scenario.raiseTo)} BB`
  const callLabel =
    toCall !== null && toCall > 0
      ? `Call ${fmt(toCall)} BB`
      : scenario.hero === 'SB' && !scenario.villain
        ? 'Limp 0.5 BB'
        : 'Call'

  return {
    mode: '6max',
    positions: POSITIONS,
    displayName: (p) => p,
    scenario,
    cards: [card1, card2],
    key,
    freqs: { raise: raiseFreq, call: callFreq, fold: foldFreq },
    seats,
    pot: round1(pot),
    toCall,
    description,
    raiseLabel,
    callLabel,
    grid: classGrid(scenario),
  }
}
