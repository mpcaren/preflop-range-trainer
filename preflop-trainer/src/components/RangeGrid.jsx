import { RANKS } from '../lib/poker.js'

// 13x13 range chart like a solver grid: cell bar height = how often the hand
// reaches this spot, horizontal color split = raise/call/fold mix.
const DESC = [...RANKS].reverse()

export default function RangeGrid({ grid, highlight }) {
  const cells = []
  for (let r = 0; r < 13; r++) {
    for (let c = 0; c < 13; c++) {
      const label =
        r === c
          ? DESC[r] + DESC[c]
          : r < c
            ? DESC[r] + DESC[c] + 's'
            : DESC[c] + DESC[r] + 'o'
      const v = grid[label] || { w: 0, raise: 0, call: 0, fold: 1 }
      const stops = []
      const rp = v.raise * 100
      const cp = v.call * 100
      if (rp > 0) stops.push(`var(--gc-raise) 0 ${rp}%`)
      if (cp > 0) stops.push(`var(--gc-call) ${rp}% ${rp + cp}%`)
      stops.push(`var(--gc-fold) ${rp + cp}% 100%`)
      cells.push(
        <div key={label} className={`rg-cell ${highlight === label ? 'rg-hl' : ''}`}>
          <span className="rg-label">{label}</span>
          {v.w > 0 && (
            <div
              className="rg-bar"
              style={{
                height: `${v.w * 100}%`,
                background: `linear-gradient(to right, ${stops.join(', ')})`,
              }}
            />
          )}
        </div>,
      )
    }
  }
  return (
    <div>
      <div className="range-grid">{cells}</div>
      <div className="rg-legend">
        <span><i className="rg-sw raise" /> raise</span>
        <span><i className="rg-sw call" /> call</span>
        <span><i className="rg-sw fold" /> fold</span>
      </div>
    </div>
  )
}
