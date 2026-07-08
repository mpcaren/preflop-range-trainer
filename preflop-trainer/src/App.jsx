import { useCallback, useEffect, useMemo, useState } from 'react'
import Table from './components/Table.jsx'
import { handClass, SUIT_SYMBOL } from './lib/poker.js'
import { buildQuestion, GROUPS } from './lib/scenarios.js'

const EPS = 0.001

function fmt(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

function pct(f) {
  return `${Math.round(f * 100)}%`
}

function describe(question) {
  const { scenario } = question
  if (!scenario.villain) {
    return `Folded to you in the ${scenario.hero}.`
  }
  const after =
    scenario.hero === 'BB'
      ? ''
      : ' Folded to you.'
  return `${scenario.villain} raises to ${fmt(scenario.openSize)} BB.${after} You are in the ${scenario.hero}.`
}

export default function App() {
  const [enabled, setEnabled] = useState({ rfi: true, bb: true, sb: true, ip: true })
  const [question, setQuestion] = useState(() => buildQuestion({ rfi: true, bb: true, sb: true, ip: true }))
  const [answer, setAnswer] = useState(null) // 'raise' | 'call' | 'fold'
  const [score, setScore] = useState({ hands: 0, correct: 0, streak: 0 })

  const nextHand = useCallback(() => {
    setQuestion(buildQuestion(enabled))
    setAnswer(null)
  }, [enabled])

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
      const next = { ...prev, [g]: !prev[g] }
      if (!Object.values(next).some(Boolean)) return prev // keep at least one
      return next
    })
  }

  const raiseLabel = question.scenario.villain
    ? `3-Bet to ${fmt(question.scenario.raiseTo)} BB`
    : `Raise to ${fmt(question.scenario.raiseTo)} BB`
  const callLabel =
    question.toCall !== null && question.toCall > 0
      ? `Call ${fmt(question.toCall)} BB`
      : question.scenario.hero === 'SB' && !question.scenario.villain
        ? 'Limp 0.5 BB'
        : 'Call'

  const wasCorrect = answered && freqs[answer] > EPS
  const [c1, c2] = question.cards
  const handLabel = `${c1[0]}${SUIT_SYMBOL[c1[1]]} ${c2[0]}${SUIT_SYMBOL[c2[1]]} (${handClass(c1, c2)})`

  return (
    <div className="app">
      <header>
        <h1>Preflop Trainer</h1>
        <div className="sub">NL50 GTO ranges · 6-max · 100 BB cash</div>
        <div className="score">
          <span>Hands: {score.hands}</span>
          <span>
            Correct: {score.correct}
            {score.hands > 0 && ` (${Math.round((score.correct / score.hands) * 100)}%)`}
          </span>
          <span>Streak: {score.streak}</span>
        </div>
      </header>

      <div className="filters">
        {Object.entries(GROUPS).map(([g, label]) => (
          <label key={g} className={enabled[g] ? 'on' : ''}>
            <input type="checkbox" checked={enabled[g]} onChange={() => toggleGroup(g)} />
            {label}
          </label>
        ))}
      </div>

      <div className="situation">{describe(question)}</div>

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
          {callLabel}
        </button>
        <button
          className={`btn raise ${answered && answer === 'raise' ? (wasCorrect ? 'picked-ok' : 'picked-bad') : ''}`}
          disabled={answered}
          onClick={() => choose('raise')}
        >
          {raiseLabel}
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
          <button className="btn next" onClick={nextHand}>
            Next hand (space)
          </button>
        </div>
      )}

      <footer>Keys: A fold · S call · D raise · Space next</footer>
    </div>
  )
}
