// Persistent per-player performance tracking (localStorage).
// Buckets: 3 spot categories x 3 position groups.

const KEY = 'preflop-trainer-stats-v1'

export const STAT_CATS = {
  rfi: 'RFI',
  threebet: '3-Bet',
  vs4bet: 'Facing 4-Bet',
}

export const POS_GROUPS = {
  early: 'Early position',
  middle: 'Middle position',
  late: 'Late position',
}

const POS_GROUP_OF = {
  UTG: 'early',
  UTG1: 'early',
  LJ: 'early',
  HJ: 'middle',
  CO: 'middle',
  BTN: 'late',
  SB: 'late',
  BB: 'late',
}

export function posGroupOf(pos) {
  return POS_GROUP_OF[pos] || null
}

// Map a (mode, scenario group) pair onto a tracked category.
// 6-max "bb"/"sb"/"ip" groups and 8-max "vsOpen" are all 3-bet decisions.
// 8-max "vs3bet" (deciding to 4-bet) is not one of the tracked categories.
export function statCatOf(mode, group) {
  if (group === 'rfi') return 'rfi'
  if (group === 'bb' || group === 'sb' || group === 'ip' || group === 'vsOpen') return 'threebet'
  if (group === 'vs4bet') return 'vs4bet'
  return null
}

export function bucketId(cat, posGroup) {
  return `${cat}:${posGroup}`
}

export function loadStats() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore */
  }
  return {}
}

function saveStats(stats) {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats))
  } catch {
    /* ignore */
  }
}

// Record one answered question. Returns the updated stats object.
export function recordAnswer(stats, mode, group, heroPos, correct) {
  const cat = statCatOf(mode, group)
  const pg = posGroupOf(heroPos)
  if (!cat || !pg) return stats
  const id = bucketId(cat, pg)
  const cur = stats[id] || { hands: 0, correct: 0 }
  const next = {
    ...stats,
    [id]: { hands: cur.hands + 1, correct: cur.correct + (correct ? 1 : 0) },
  }
  saveStats(next)
  return next
}

export function resetStats() {
  saveStats({})
  return {}
}

export const MIN_SAMPLE = 5

// Buckets with enough data, sorted weakest first.
export function weakestBuckets(stats) {
  return Object.entries(stats)
    .filter(([, v]) => v.hands >= MIN_SAMPLE)
    .map(([id, v]) => ({ id, ...v, acc: v.correct / v.hands }))
    .sort((a, b) => a.acc - b.acc)
}
