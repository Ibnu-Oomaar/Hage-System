import { useId, useState } from 'react'
import { useElementWidth } from '../../hooks/useElementWidth.js'

const HEIGHT = 220
const PAD = { top: 12, right: 10, bottom: 26, left: 34 }

/** Whole-number ticks: counts never show fractions. */
function ticksFor(max) {
  const step = Math.max(1, Math.ceil(max / 4))
  const size = [1, 2, 5, 10].map((base) => base * 10 ** Math.floor(Math.log10(step))).find((value) => value >= step)
  return [0, 1, 2, 3, 4].map((index) => index * size)
}

/** A smooth line that never overshoots the data (monotone cubic). */
function smoothPath(points) {
  if (points.length < 2) return ''
  const slopes = points.slice(1).map((point, i) => (point.y - points[i].y) / (point.x - points[i].x))
  const tangents = points.map((_, i) => {
    const before = slopes[i - 1] ?? slopes[0]
    const after = slopes[i] ?? slopes[slopes.length - 1]
    if (before * after <= 0) return 0
    return (2 * before * after) / (before + after)
  })
  return points.slice(1).reduce((path, point, i) => {
    const start = points[i]
    const third = (point.x - start.x) / 3
    return `${path} C${start.x + third} ${start.y + tangents[i] * third} ${point.x - third} ${point.y - tangents[i + 1] * third} ${point.x} ${point.y}`
  }, `M${points[0].x} ${points[0].y}`)
}

/** One series over time. Hover, or focus and use the arrow keys, to read a value. */
export default function AreaChart({ data, unit, caption }) {
  const [ref, width] = useElementWidth()
  const [active, setActive] = useState(null)
  const gradient = useId()

  const ticks = ticksFor(Math.max(0, ...data.map((item) => item.value)))
  const top = ticks[ticks.length - 1]
  const innerWidth = Math.max(0, width - PAD.left - PAD.right)
  const innerHeight = HEIGHT - PAD.top - PAD.bottom
  const x = (index) => PAD.left + (data.length > 1 ? (index / (data.length - 1)) * innerWidth : innerWidth / 2)
  const y = (value) => PAD.top + innerHeight - (value / top) * innerHeight
  const points = data.map((item, index) => ({ x: x(index), y: y(item.value) }))
  const line = smoothPath(points)
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(innerWidth / 64))))
  const current = active !== null && active < data.length ? active : null

  function move(event) {
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left - PAD.left
    const index = Math.round((offset / Math.max(1, innerWidth)) * (data.length - 1))
    setActive(Math.min(data.length - 1, Math.max(0, index)))
  }

  function onKey(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const step = event.key === 'ArrowLeft' ? -1 : 1
    setActive((index) => Math.min(data.length - 1, Math.max(0, (index ?? data.length - 1) + step)))
  }

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          className="block touch-pan-y"
          role="img"
          aria-label={caption}
          tabIndex={0}
          onPointerMove={move}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
        >
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--chart-grid)" />
              <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="var(--text-secondary)">
                {tick}
              </text>
            </g>
          ))}
          {data.map((item, index) =>
            (data.length - 1 - index) % every === 0 ? (
              <text
                key={item.label}
                x={x(index)}
                y={HEIGHT - 8}
                textAnchor={index === data.length - 1 ? 'end' : index === 0 ? 'start' : 'middle'}
                fontSize="11"
                fill="var(--text-secondary)"
              >
                {item.label}
              </text>
            ) : null,
          )}
          {line && (
            <>
              <path d={`${line} L${x(data.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z`} fill={`url(#${gradient})`} />
              <path d={line} fill="none" stroke="var(--chart-1)" strokeWidth="2" strokeLinecap="round" />
            </>
          )}
          {current !== null && (
            <g>
              <line x1={x(current)} x2={x(current)} y1={PAD.top} y2={y(0)} stroke="var(--text-secondary)" strokeDasharray="3 3" />
              <circle cx={x(current)} cy={y(data[current].value)} r="5" fill="var(--chart-1)" stroke="var(--surface)" strokeWidth="2" />
            </g>
          )}
        </svg>
      )}
      {current !== null && width > 0 && (
        <div
          className="on-frame pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-frame px-2.5 py-1.5 text-center text-xs"
          style={{ left: Math.min(width - 44, Math.max(44, x(current))), top: y(data[current].value) - 8 }}
          role="status"
        >
          <span className="block font-semibold">{data[current].value} {unit}</span>
          <span className="text-muted">{data[current].label}</span>
        </div>
      )}
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {data.map((item) => (
            <tr key={item.label}>
              <th scope="row">{item.label}</th>
              <td>{item.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
