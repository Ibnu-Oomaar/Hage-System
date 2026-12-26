import { useState } from 'react'

/* Two counts per period, one stacked on the other: solid ink below, striped indigo above. */
const FILLS = ['bg-ink', 'hatch-accent']

export default function StackedBars({ labels, series, caption }) {
  const [active, setActive] = useState(null)
  const totals = labels.map((_, index) => series.reduce((sum, item) => sum + item.values[index], 0))
  const max = Math.max(4, Math.ceil(Math.max(...totals) / 4) * 4)
  const ticks = [4, 3, 2, 1, 0].map((step) => (max / 4) * step)
  const describe = (index) => `${labels[index]}: ${series.map((item) => `${item.values[index]} ${item.name.toLowerCase()}`).join(', ')}`

  return (
    <div className="flex flex-1 flex-col rounded-2xl bg-shell p-3">
      <ul className="mb-3 flex flex-wrap justify-end gap-x-4 gap-y-1 text-xs">
        {series.map((item, index) => (
          <li key={item.name} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${FILLS[index]}`} aria-hidden="true" />
            {item.name}
          </li>
        ))}
      </ul>

      <div className="relative flex min-h-48 flex-1 gap-2" aria-hidden="true">
        <div className="flex flex-col justify-between text-right text-[0.7rem] leading-none text-muted">
          {ticks.map((tick) => (
            <span key={tick} className="h-0 min-w-4 -translate-y-1">{tick}</span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="absolute inset-0 flex flex-col justify-between">
            {ticks.map((tick) => (
              <span key={tick} className="border-t border-dashed border-line" />
            ))}
          </div>
          <div className="absolute inset-0 flex items-stretch justify-around gap-1">
            {labels.map((label, index) => (
              <div
                key={label}
                className="flex min-w-0 max-w-8 flex-1 flex-col-reverse gap-0.5"
                onPointerEnter={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
              >
                {series.map((item, at) =>
                  item.values[index] ? (
                    <span
                      key={item.name}
                      className={`column-grow w-full rounded-md ${FILLS[at]}`}
                      style={{ height: `${(item.values[index] / max) * 100}%`, minHeight: 6, animationDelay: `${index * 40}ms` }}
                    />
                  ) : null,
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-2 flex justify-around gap-1 pl-6 text-[0.7rem] text-muted" aria-hidden="true">
        {labels.map((label, index) => (
          // Twelve month names do not fit a narrow card, so every other one is hidden there.
          <span key={label} className={`min-w-0 flex-1 truncate text-center ${labels.length > 8 && index % 2 ? 'invisible sm:visible' : ''}`}>
            {label.split(' ')[0]}
          </span>
        ))}
      </div>
      <p role="status" className="mt-2 min-h-4 text-center text-xs text-muted">
        {active !== null ? describe(active) : totals.every((total) => !total) ? 'Nothing in this period yet.' : ''}
      </p>

      {/* A table ignores a width of one pixel, so the wrapper does the hiding. */}
      <div className="sr-only">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              {series.map((item) => (
                <th key={item.name} scope="col">{item.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((label, index) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {series.map((item) => (
                  <td key={item.name}>{item.values[index]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
