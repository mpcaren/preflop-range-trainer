import { useCallback, useEffect, useMemo, useState } from 'react'
import Table from './components/Table.jsx'
import RangeGrid from './components/RangeGrid.jsx'
import { SUIT_SYMBOL, handClass } from './lib/poker.js'
import { buildQuestion, GROUPS } from './lib/scenarios.js'
import { buildQuestion8, GROUPS8 } from './lib/scenarios8.js'

const EPS = 0.001

const MODES = {
  '6max': { label: 'NL50 6-max', groups: GROUPS, build: buildQuestion },
  '8max': { label: '100bb 8-max (no rake)', groups: GROUPS8, build: buildQuestion8 },
}

const DEFAULT_ENABLED = {
  '6max': { rfi: true, bb: true, sb: true, ip: true },
  '8max': { rfi: true, vsOpen: true, vs3bet: true, vs4bet: true },
}

function pct(f) {
  return `${Math.round(f * 100)}%`
}

export default function App() {
  const [mode, setMode] = useState('6max')
  const [enabled, setEnabled] = useState(DEFAULT_ENABLED)
  const [question, setQuestion] = useState(() => buildQuestion(DEFAULT_ENABLED['6max']))
  const [answer, setAnswer] = useState(null) // 'raise' | 'call' | 'fold'
  const [score, setScore] = useState({ hands: 0, correct: 0, streak: 0 })

  const nextHand = useCallback(
    (m = mode, en = enabled) => {
      setQuestion(MODES[m].build(en[m]))
      setAnswer(null)
    },
    [mode, enabled],
  )

  const switchMode = (m) => {
    if (m === mode) return
    setMode(m)
    nextHand(m, enabled)
  }

  const answered = answer !== null
  const { freqs } = question

  const best = useMemo(() => {
    const entries = Object.entries(freqs)
    entries.sort((a, b) => b[1] - a[1])
    return entries[0][0]
  }, [freqs])

  const choose = useCallback(
    (action) => {
      if (answered) return
      const ok = freqs[action] > EPS
      setAnswer(action)
      setScore((s) => ({
        hands: s.hands + 1,
        correct: s.correct + (ok ? 1 : 0),
        streak: ok ? s.streak + 1 : 0,
      }))
    },
    [answered, freqs],
  )

  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase()
      if (answered && (k === ' ' || k === 'enter' || k === 'n')) {
        e.preventDefault()
        nextHand()
      } else if (!answered) {
        if (k === 'a') choose('fold')
        if (k === 's') choose('call')
        if (k === 'd') choose('raise')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answered, choose, nextHand])

  const toggleGroup = (g) => {
    setEnabled((prev) => {
      const cur = prev[mode]
      const next = { ...cur, [g]: !cur[g] }
      if (!Object.values(next).some(Boolean)) return prev // keep at least one
      return { ...prev, [mode]: next }
    })
  }

  const wasCorrect = answered && freqs[answer] > EPS
  const [c1, c2] = question.cards
  const handLabel = `${c1[0]}${SUIT_SYMBOL[c1[1]]} ${c2[0]}${SUIT_SYMBOL[c2[1]]} (${handClass(c1, c2)})`
  const groups = MODES[mode].groups

  return (
    <div className="app">
      <header>
        <h1>Preflop Trainer</h1>
        <div className="sub">100 BB cash · GTO ranges</div>
        <div className="score">
          <span>Hands: {score.hands}</span>
          <span>
            Correct: {score.correct}
            {score.hands > 0 && ` (${Math.round((score.correct / score.hands) * 100)}%)`}
          </span>
          <span>Streak: {score.streak}</span>
        </div>
      </header>

      <div className="mode-row">
        <div className="mode-toggle">
          {Object.entries(MODES).map(([m, cfg]) => (
            <button
              key={m}
              className={`mode-btn ${mode === m ? 'active' : ''}`}
              onClick={() => switchMode(m)}
            >
              {cfg.label}
            </button>
          ))}
        </div>
        <div className="filters">
          {Object.entries(groups).map(([g, label]) => (
            <label key={g} className={enabled[mode][g] ? 'on' : ''}>
              <input
                type="checkbox"
                checked={!!enabled[mode][g]}
                onChange={() => toggleGroup(g)}
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="situation">{question.description}</div>

      <Table question={question} />

      <div className="actions">
        <button
          className={`btn fold ${answered && answer === 'fold' ? (wasCorrect ? 'picked-ok' : 'picked-bad') : ''}`}
          disabled={answered}
          onClick={() => choose('fold')}
        >
          Fold
        </button>
        <button
          className={`btn call ${answered && answer === 'call' ? (wasCorrect ? 'picked-ok' : 'picked-bad') : ''}`}
          disabled={answered}
          onClick={() => choose('call')}
        >
          {question.callLabel}
        </button>
        <button
          className={`btn raise ${answered && answer === 'raise' ? (wasCorrect ? 'picked-ok' : 'picked-bad') : ''}`}
          disabled={answered}
          onClick={() => choose('raise')}
        >
          {question.raiseLabel}
        </button>
      </div>

      {answered && (
        <div className={`feedback ${wasCorrect ? 'ok' : 'bad'}`}>
          <div className="verdict">
            {wasCorrect
              ? freqs[answer] >= freqs[best] - EPS
                ? '✓ Correct — that is the most frequent GTO action.'
                : '✓ Acceptable — GTO mixes this action.'
              : '✗ Incorrect — GTO never takes that action here.'}
          </div>
          <div className="hand-label">{handLabel}</div>
          <div className="mix">
            {['raise', 'call', 'fold'].map((a) => (
              <div key={a} className="mix-row">
                <span className="mix-label">{a}</span>
                <div className="mix-bar">
                  <div className={`mix-fill ${a}`} style={{ width: pct(freqs[a]) }} />
                </div>
                <span className="mix-pct">{pct(freqs[a])}</span>
              </div>
            ))}
          </div>
          <RangeGrid grid={question.grid} highlight={handClass(c1, c2)} />
          <button className="btn next" onClick={() => nextHand()}>
            Next hand (space)
          </button>
        </div>
      )}

      <footer>Keys: A fold · S call · D raise · Space next</footer>
    </div>
  )
}
