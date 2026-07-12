import { useCallback, useEffect, useMemo, useState } from 'react'
import Table from './components/Table.jsx'
import RangeGrid from './components/RangeGrid.jsx'
import Menu from './components/Menu.jsx'
import { SUIT_SYMBOL, handClass } from './lib/poker.js'
import { MODES, ALL_GROUPS, sessionLabel, nextQuestion } from './lib/session.js'
import { loadStats, recordAnswer, resetStats } from './lib/stats.js'

const EPS = 0.001

function pct(f) {
  return `${Math.round(f * 100)}%`
}

export default function App() {
  const [stats, setStats] = useState(() => loadStats())
  const [session, setSession] = useState(null) // null = main menu
  const [question, setQuestion] = useState(null)
  const [answer, setAnswer] = useState(null) // 'raise' | 'call' | 'fold'
  const [score, setScore] = useState({ hands: 0, correct: 0, streak: 0 })

  const startSession = useCallback((mode, onlyGroup = null) => {
    const groups = onlyGroup
      ? Object.fromEntries(Object.keys(ALL_GROUPS[mode]).map((g) => [g, g === onlyGroup]))
      : { ...ALL_GROUPS[mode] }
    const s = { type: 'mode', mode, groups }
    setSession(s)
    setQuestion(nextQuestion(s))
    setAnswer(null)
    setScore({ hands: 0, correct: 0, streak: 0 })
  }, [])

  const startDrill = useCallback((cat, posGroup) => {
    const s = { type: 'bucket', cat, posGroup }
    setSession(s)
    setQuestion(nextQuestion(s))
    setAnswer(null)
    setScore({ hands: 0, correct: 0, streak: 0 })
  }, [])

  const toMenu = useCallback(() => {
    setSession(null)
    setQuestion(null)
    setAnswer(null)
  }, [])

  const nextHand = useCallback(() => {
    if (!session) return
    setQuestion(nextQuestion(session))
    setAnswer(null)
  }, [session])

  const answered = answer !== null
  const freqs = question?.freqs

  const best = useMemo(() => {
    if (!freqs) return null
    const entries = Object.entries(freqs)
    entries.sort((a, b) => b[1] - a[1])
    return entries[0][0]
  }, [freqs])

  const choose = useCallback(
    (action) => {
      if (!question || answered) return
      const ok = freqs[action] > EPS
      setAnswer(action)
      setScore((s) => ({
        hands: s.hands + 1,
        correct: s.correct + (ok ? 1 : 0),
        streak: ok ? s.streak + 1 : 0,
      }))
      setStats((st) =>
        recordAnswer(st, question.mode, question.scenario.group, question.scenario.hero, ok),
      )
    },
    [question, answered, freqs],
  )

  useEffect(() => {
    const onKey = (e) => {
      if (!session) return
      const k = e.key.toLowerCase()
      if (k === 'escape') {
        toMenu()
      } else if (answered && (k === ' ' || k === 'enter' || k === 'n')) {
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
  }, [session, answered, choose, nextHand, toMenu])

  const toggleGroup = (g) => {
    setSession((prev) => {
      if (!prev || prev.type !== 'mode') return prev
      const next = { ...prev.groups, [g]: !prev.groups[g] }
      if (!Object.values(next).some(Boolean)) return prev // keep at least one
      return { ...prev, groups: next }
    })
  }

  const onReset = () => {
    if (window.confirm('Clear all recorded weak-spot statistics?')) setStats(resetStats())
  }

  if (!session) {
    return <Menu stats={stats} onStart={startSession} onDrill={startDrill} onReset={onReset} />
  }

  const wasCorrect = answered && freqs[answer] > EPS
  const [c1, c2] = question.cards
  const handLabel = `${c1[0]}${SUIT_SYMBOL[c1[1]]} ${c2[0]}${SUIT_SYMBOL[c2[1]]} (${handClass(c1, c2)})`

  return (
    <div className="app">
      <header>
        <button className="menu-link" onClick={toMenu}>
          ◂ Menu
        </button>
        <h1>Preflop Trainer</h1>
        <div className="sub">{sessionLabel(session)}</div>
        <div className="score">
          <span>Hands: {score.hands}</span>
          <span>
            Correct: {score.correct}
            {score.hands > 0 && ` (${Math.round((score.correct / score.hands) * 100)}%)`}
          </span>
          <span>Streak: {score.streak}</span>
        </div>
      </header>

      {session.type === 'mode' && (
        <div className="filters">
          {Object.entries(MODES[session.mode].groups).map(([g, label]) => (
            <label key={g} className={session.groups[g] ? 'on' : ''}>
              <input
                type="checkbox"
                checked={!!session.groups[g]}
                onChange={() => toggleGroup(g)}
              />
              {label}
            </label>
          ))}
        </div>
      )}
      {session.type === 'bucket' && (
        <div className="drill-badge">
          Drilling: {sessionLabel(session)} — mixed 6-max and 8-max spots
        </div>
      )}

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

      <footer>Keys: A fold · S call · D raise · Space next · Esc menu</footer>
    </div>
  )
}
