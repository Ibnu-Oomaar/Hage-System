/** A tiny trend beside a number. The number and its caption carry the information. */
export default function Sparkline({ values }) {
  const max = Math.max(1, ...values)
  const points = values.map((value, index) => [
    2 + (index / Math.max(1, values.length - 1)) * 76,
    30 - (value / max) * 26,
  ])
  const line = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x} ${y}`).join(' ')

  return (
    <svg width="80" height="32" viewBox="0 0 80 32" aria-hidden="true" className="shrink-0">
      <path d={`${line} L78 32 L2 32 Z`} fill="var(--chart-1)" opacity="0.14" />
      <path d={line} fill="none" stroke="var(--chart-1)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
