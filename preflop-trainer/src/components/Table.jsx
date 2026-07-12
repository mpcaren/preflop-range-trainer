import { SUIT_SYMBOL } from '../lib/poker.js'

// Seat anchors are computed on an ellipse, index 0 = bottom center (hero),
// proceeding clockwise.
function seatSpots(n) {
  const spots = []
  const bets = []
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / n
    spots.push({
      left: `${50 + 44 * Math.cos(a)}%`,
      top: `${48 + 40 * Math.sin(a)}%`,
    })
    bets.push({
      left: `${50 + 27 * Math.cos(a)}%`,
      top: `${48 + 22 * Math.sin(a)}%`,
    })
  }
  return { spots, bets }
}

function Card({ card }) {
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
  const { seats, scenario, cards, pot, positions, displayName } = question
  const heroIdx = positions.indexOf(scenario.hero)
  const n = positions.length
  const { spots, bets } = seatSpots(n)

  return (
    <div className={`table-wrap seats-${n}`}>
      <div className="table-felt">
        <div className="pot">Pot: {fmt(pot)} BB</div>

        {seats.map((seat) => {
          // Rotate so hero lands on visual spot 0 (bottom center).
          const visual = (positions.indexOf(seat.pos) - heroIdx + n) % n
          const spot = spots[visual]
          const betSpot = bets[visual]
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
                    {displayName(seat.pos)}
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
