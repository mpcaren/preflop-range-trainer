import { SCENARIOS, GROUPS, buildQuestion, buildQuestionFor } from './scenarios.js'
import { SCENARIOS8, GROUPS8, buildQuestion8, buildQuestion8For } from './scenarios8.js'
import { STAT_CATS, POS_GROUPS, statCatOf, posGroupOf } from './stats.js'

export const MODES = {
  '6max': { label: 'NL50 6-max', groups: GROUPS, build: buildQuestion },
  '8max': { label: '100bb 8-max (no rake)', groups: GROUPS8, build: buildQuestion8 },
}

export const ALL_GROUPS = {
  '6max': { rfi: true, bb: true, sb: true, ip: true },
  '8max': { rfi: true, vsOpen: true, vs3bet: true, vs4bet: true },
}

// A session is either:
//   { type: 'mode', mode, groups }                — normal practice, chips shown
//   { type: 'bucket', cat, posGroup }             — weak-spot drill across both modes
export function sessionLabel(session) {
  if (session.type === 'mode') return MODES[session.mode].label
  return `${STAT_CATS[session.cat]} · ${POS_GROUPS[session.posGroup]}`
}

function bucketPool(cat, posGroup) {
  const pool = []
  for (const s of SCENARIOS) {
    if (statCatOf('6max', s.group) === cat && posGroupOf(s.hero) === posGroup)
      pool.push({ mode: '6max', scenario: s })
  }
  for (const s of SCENARIOS8) {
    if (statCatOf('8max', s.group) === cat && posGroupOf(s.hero) === posGroup && s.cumTotal > 0)
      pool.push({ mode: '8max', scenario: s })
  }
  return pool
}

export function bucketHasScenarios(cat, posGroup) {
  return bucketPool(cat, posGroup).length > 0
}

export function nextQuestion(session) {
  if (session.type === 'mode') {
    return MODES[session.mode].build(session.groups)
  }
  const pool = bucketPool(session.cat, session.posGroup)
  const pick = pool[Math.floor(Math.random() * pool.length)]
  return pick.mode === '6max' ? buildQuestionFor(pick.scenario) : buildQuestion8For(pick.scenario)
}
