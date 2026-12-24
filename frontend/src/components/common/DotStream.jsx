/*
 * The landing page illustration: many loose questions gather above a gap, and
 * one at a time crosses it. Positions come from a fixed seed, so the picture is
 * the same on every visit. Motion stops for people who prefer reduced motion.
 */
const WIDTH = 440
const MIDDLE = WIDTH / 2
const SHELF = 130

function seeded(seed) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

const random = seeded(2024)
const DOTS = Array.from({ length: 30 }, (_, index) => {
  const x = 40 + random() * (WIDTH - 80)
  const y = 6 + random() * 100
  const duration = 5 + random() * 4
  return {
    id: index,
    x,
    y,
    dx: (MIDDLE - x) * 0.25 + (random() - 0.5) * 24,
    dy: SHELF - y,
    duration,
    delay: -random() * duration,
  }
})

export default function DotStream({ className = '' }) {
  return (
    <svg viewBox={`0 0 ${WIDTH} 340`} className={className} role="img" aria-label="Many questions gathering above a gap, with one crossing it">
      <line x1={MIDDLE} y1="4" x2={MIDDLE} y2="336" stroke="var(--text-secondary)" strokeOpacity="0.45" strokeDasharray="1.5 7" />
      {DOTS.map((dot) => (
        <circle
          key={dot.id}
          cx={dot.x}
          cy={dot.y}
          r="2.6"
          fill="var(--text-secondary)"
          className="drift"
          style={{
            '--dx': `${dot.dx}px`,
            '--dy': `${dot.dy}px`,
            '--duration': `${dot.duration}s`,
            '--delay': `${dot.delay}s`,
          }}
        />
      ))}
      <circle cx={MIDDLE} cy={SHELF + 8} r="4.5" fill="var(--brand-teal)" className="crossing" style={{ '--travel': '190px' }} />
      <text x={MIDDLE + 20} y="212" className="mono-label" fill="var(--text-secondary)" fontSize="11">
        The gap
      </text>
    </svg>
  )
}
