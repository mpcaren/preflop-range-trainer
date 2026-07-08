import { SUIT_SYMBOL } from '../lib/poker.js'
import { POSITIONS } from '../lib/scenarios.js'

// Visual seat anchors around the oval, index 0 = bottom center (hero),
// proceeding clockwise.
const SEAT_SPOTS = [
  { left: '50%', top: '88%' },
  { left: '12%', top: '72%' },
  { left: '8%', top: '30%' },
  { left: '50%', top: '10%' },
  { left: '92%', top: '30%' },
  { left: '88%', top: '72%' },
]

// Where each seat's bet chips sit (pulled toward table center).
const BET_SPOTS = [
  { left: '50%', top: '66%' },
  { left: '26%', top: '60%' },
  { left: '24%', top: '35%' },
  { left: '50%', top: '28%' },
  { left: '76%', top: '35%' },
  { left: '74%', top: '60%' },
]

function Card({ card, faceDown }) {
  if (faceDown) return <div className="card back" />
  const rank = card[0]
  const suit = card[1]
  return (
    <div className={`card suit-${suit}`}>
      <span className="card-rank">{rank}</span>
      <span className="card-suit">{SUIT_SYMBOL[suit]}</span>
    </div>
  )
}

function fmt(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

export default function Table({ question }) {
  const { seats, scenario, cards, pot } = question
  const heroIdx = POSITIONS.indexOf(scenario.hero)

  return (
    <div className="table-wrap">
      <div className="table-felt">
        <div className="pot">Pot: {fmt(pot)} BB</div>

        {seats.map((seat) => {
          // Rotate so hero lands on visual spot 0 (bottom center).
          const visual = (POSITIONS.indexOf(seat.pos) - heroIdx + 6) % 6
          const spot = SEAT_SPOTS[visual]
          const betSpot = BET_SPOTS[visual]
          const isHero = seat.status === 'hero'
          return (
            <div key={seat.pos}>
              <div
                className={`seat ${seat.status}`}
                style={{ left: spot.left, top: spot.top }}
              >
                {isHero && (
                  <div className="hole-cards">
                    <Card card={cards[0]} />
                    <Card card={cards[1]} />
                  </div>
                )}
                <div className="seat-plate">
                  <span className="seat-pos">
                    {seat.pos}
                    {seat.pos === 'BTN' && <span className="dealer-chip">D</span>}
                  </span>
                  <span className="seat-stack">{fmt(seat.stack)} BB</span>
                  {seat.status === 'folded' && <span className="seat-note">folded</span>}
                  {seat.status === 'raised' && (
                    <span className="seat-note raise-note">raised</span>
                  )}
                  {isHero && <span className="seat-note hero-note">you</span>}
                </div>
              </div>
              {seat.committed > 0 && (
                <div className="bet" style={{ left: betSpot.left, top: betSpot.top }}>
                  <span className="chip" />
                  {fmt(seat.committed)}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
