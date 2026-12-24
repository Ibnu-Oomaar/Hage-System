import { Link } from 'react-router-dom'

/** Magnitudes in one hue, each labelled with its value. `max` fixes the full width. */
export default function BarList({ items, max }) {
  const top = max ?? Math.max(1, ...items.map((item) => item.value ?? 0))

  return (
    <ul className="space-y-3.5">
      {items.map((item) => {
        const body = (
          <>
            <span className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium">{item.label}</span>
              <span className="shrink-0 tabular-nums text-muted">{item.display ?? item.value ?? '–'}</span>
            </span>
            <span className="mt-1.5 block h-2 rounded-full" style={{ background: 'var(--chart-grid)' }} aria-hidden="true">
              <span
                className="block h-full rounded-full"
                style={{ width: `${Math.min(100, ((item.value ?? 0) / top) * 100)}%`, background: 'var(--chart-1)' }}
              />
            </span>
          </>
        )
        return (
          <li key={item.key || item.label}>
            {item.to ? (
              <Link to={item.to} className="block hover:text-primary">{body}</Link>
            ) : (
              body
            )}
          </li>
        )
      })}
    </ul>
  )
}
