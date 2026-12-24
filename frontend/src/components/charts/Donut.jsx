import { useState } from 'react'

const RADIUS = 15.915 // circumference of 100, so lengths are percentages
const GAP = 0.8

/** Shares of a whole: up to two named parts plus "Others". The legend carries every value. */
export default function Donut({ segments, total, label }) {
  const [active, setActive] = useState(null)
  const arcs = segments.reduce((list, segment) => {
    const start = list.length ? list[list.length - 1].end : 0
    return [...list, { ...segment, start, end: start + (segment.value / total) * 100 }]
  }, [])
  const shown = arcs.find((arc) => arc.label === active)
  const percent = (value) => `${Math.round((value / total) * 100)}%`

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <div className="relative size-44 shrink-0">
        <svg viewBox="0 0 40 40" className="size-full -rotate-90" aria-hidden="true">
          {arcs.map((arc) => {
            const length = Math.max(0.1, arc.end - arc.start - (arcs.length > 1 ? GAP : 0))
            return (
              <circle
                key={arc.label}
                cx="20"
                cy="20"
                r={RADIUS}
                fill="none"
                stroke={arc.color}
                strokeWidth={active === arc.label ? 7 : 6}
                strokeDasharray={`${length} ${100 - length}`}
                strokeDashoffset={-arc.start}
                onPointerEnter={() => setActive(arc.label)}
                onPointerLeave={() => setActive(null)}
              />
            )
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-2xl font-semibold">{shown ? shown.value : total}</span>
          <span className="max-w-24 truncate text-xs text-muted">{shown ? shown.label : label}</span>
        </div>
      </div>
      <ul className="min-w-40 flex-1 space-y-2.5">
        {arcs.map((arc) => (
          <li
            key={arc.label}
            className="flex items-center gap-2 text-sm"
            onPointerEnter={() => setActive(arc.label)}
            onPointerLeave={() => setActive(null)}
          >
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: arc.color }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{arc.label}</span>
            <span className="tabular-nums text-muted">
              {arc.value} ({percent(arc.value)})
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
