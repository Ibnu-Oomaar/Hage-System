import { Link } from 'react-router-dom'
import { addedThisMonth, seriesFor } from '../../utils/series.js'
import Icon from '../common/Icon.jsx'
import Sparkline from './Sparkline.jsx'

/**
 * A headline count. `records` (with `createdAt`) draws the six-month trend; without
 * them `note` says something true about the number instead. `inverted` is the dark card.
 */
export default function StatCard({ icon, label, value, to, records, note, inverted = false }) {
  const added = records ? addedThisMonth(records) : 0

  return (
    <Link
      to={to}
      className={`flex flex-col rounded-2xl border border-line p-4 hover:border-primary ${
        inverted ? 'on-frame bg-frame' : 'bg-card'
      }`}
    >
      <span
        className="flex size-9 items-center justify-center rounded-xl text-primary"
        style={{ background: 'color-mix(in srgb, var(--brand-purple) 16%, transparent)' }}
      >
        <Icon name={icon} />
      </span>
      <span className="mt-3 text-sm text-muted">{label}</span>
      <span className="flex items-end justify-between gap-2">
        <span className="font-display text-3xl font-semibold">{value ?? '–'}</span>
        {records && value > 0 && <Sparkline values={seriesFor(records, '6m').map((point) => point.value)} />}
      </span>
      <span className="mt-1 flex items-center gap-1.5 text-xs text-muted">
        {records && added > 0 && <Icon name="trend" size={13} className="text-accent-ink" />}
        {records ? (
          <span>
            <strong className={`font-semibold ${added > 0 ? 'text-accent-ink' : ''}`}>+{added}</strong> this month
          </span>
        ) : (
          note
        )}
      </span>
    </Link>
  )
}
