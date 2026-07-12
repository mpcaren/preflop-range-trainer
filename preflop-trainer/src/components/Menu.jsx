import { Fragment } from 'react'
import { STAT_CATS, POS_GROUPS, MIN_SAMPLE, bucketId, weakestBuckets } from '../lib/stats.js'
import { bucketHasScenarios } from '../lib/session.js'

const CATEGORY_CARDS = {
  '8max': [
    { group: 'rfi', title: 'Open raises (RFI)', desc: 'Unopened pots, all 7 positions' },
    { group: 'vsOpen', title: 'Facing an open', desc: '3-bet, call or fold vs a raise' },
    { group: 'vs3bet', title: 'Facing a 3-bet', desc: 'You opened and got 3-bet' },
    { group: 'vs4bet', title: 'Facing a 4-bet', desc: 'You 3-bet and got 4-bet' },
  ],
  '6max': [
    { group: 'rfi', title: 'Open raises (RFI)', desc: 'Unopened pots, LJ to SB' },
    { group: 'bb', title: 'BB defense', desc: '3-bet, call or fold in the BB' },
    { group: 'sb', title: 'SB vs open', desc: '3-bet or fold in the SB' },
    { group: 'ip', title: 'In-position 3-bets', desc: 'Facing an open, in position' },
  ],
}

function accClass(acc) {
  if (acc >= 0.8) return 'good'
  if (acc >= 0.6) return 'mid'
  return 'bad'
}

export function WeakSpots({ stats, onDrill, onReset }) {
  const weakest = weakestBuckets(stats)
  const worstId = weakest.length > 0 && weakest[0].acc < 1 ? weakest[0].id : null
  return (
    <section className="weak-spots">
      <div className="ws-head">
        <h2>Your weak spots</h2>
        {Object.keys(stats).length > 0 && (
          <button className="ws-reset" onClick={onReset}>
            reset
          </button>
        )}
      </div>
      <div className="ws-grid">
        <div className="ws-corner" />
        {Object.values(POS_GROUPS).map((label) => (
          <div key={label} className="ws-col-label">
            {label.replace(' position', '')}
          </div>
        ))}
        {Object.entries(STAT_CATS).map(([cat, catLabel]) => (
          <Fragment key={cat}>
            <div className="ws-row-label">{catLabel}</div>
            {Object.keys(POS_GROUPS).map((pg) => {
              const id = bucketId(cat, pg)
              const v = stats[id]
              const playable = bucketHasScenarios(cat, pg)
              const hasData = v && v.hands >= MIN_SAMPLE
              const acc = v && v.hands > 0 ? v.correct / v.hands : null
              return (
                <button
                  key={id}
                  className={`ws-cell ${hasData ? accClass(acc) : 'empty'} ${id === worstId ? 'worst' : ''}`}
                  disabled={!playable}
                  onClick={() => onDrill(cat, pg)}
                  title={playable ? 'Practice these spots' : 'No ranges for this bucket'}
                >
                  {v && v.hands > 0 ? (
                    <>
                      <span className="ws-acc">{Math.round(acc * 100)}%</span>
                      <span className="ws-n">{v.hands} hands</span>
                    </>
                  ) : (
                    <span className="ws-n">{playable ? 'no data' : '—'}</span>
                  )}
                  {playable && <span className="ws-go">practice ▸</span>}
                </button>
              )
            })}
          </Fragment>
        ))}
      </div>
      <div className="ws-hint">
        {worstId
          ? 'Lowest-accuracy bucket is highlighted. Click any cell to drill those spots.'
          : `Play at least ${MIN_SAMPLE} hands in a bucket to see your accuracy. Click any cell to drill it.`}
      </div>
    </section>
  )
}

export default function Menu({ stats, onStart, onDrill, onReset }) {
  return (
    <div className="menu">
      <div className="menu-hero">
        <h1>Preflop Trainer</h1>
        <p>GTO preflop quizzes · 100 BB cash games</p>
        <div className="menu-main-buttons">
          <button className="menu-big m8" onClick={() => onStart('8max')}>
            <span className="mb-title">Practice all 8-max spots</span>
            <span className="mb-sub">100bb · no rake · RFI through 4-bet pots</span>
          </button>
          <button className="menu-big m6" onClick={() => onStart('6max')}>
            <span className="mb-title">Practice all 6-max spots</span>
            <span className="mb-sub">NL50 · RFI and 3-bet spots</span>
          </button>
        </div>
      </div>

      <WeakSpots stats={stats} onDrill={onDrill} onReset={onReset} />

      {Object.entries(CATEGORY_CARDS).map(([mode, cards]) => (
        <section key={mode} className="menu-cats">
          <h2>{mode === '8max' ? '8-max spots' : '6-max spots'}</h2>
          <div className="cat-cards">
            {cards.map((c) => (
              <button key={c.group} className="cat-card" onClick={() => onStart(mode, c.group)}>
                <span className="cc-title">{c.title}</span>
                <span className="cc-desc">{c.desc}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
