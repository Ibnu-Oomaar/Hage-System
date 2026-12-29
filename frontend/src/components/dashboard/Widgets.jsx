import { Link } from 'react-router-dom'
import { addedThisMonth } from '../../utils/series.js'
import Artwork from '../art/Artwork.jsx'
import Icon from '../common/Icon.jsx'

/* The building blocks of the two dashboards. */

function partOfDay(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  return hour < 17 ? 'Good afternoon' : 'Good evening'
}

export function Greeting({ name, children, art = 'campus' }) {
  return (
    <header className="banner rise mb-5 flex items-center overflow-hidden rounded-3xl">
      <div className="min-w-0 flex-1 px-5 py-6 sm:px-7">
        <h1 className="text-3xl font-medium sm:text-4xl">
          {partOfDay()}, {name || 'there'}
        </h1>
        <p className="mt-1.5 text-sm text-muted sm:text-base">{children}</p>
      </div>
      <div className="hidden w-56 shrink-0 pr-4 md:block" aria-hidden="true">
        <Artwork name={art} className="my-1" />
      </div>
    </header>
  )
}

export function Widget({ title, hint, action, children, className = '' }) {
  return (
    <section className={`flex min-w-0 flex-col rounded-3xl bg-card p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {hint && <p className="text-xs text-muted">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

const actionClass = 'flex h-11 flex-1 items-center justify-center whitespace-nowrap rounded-full px-4 text-sm font-medium'

/** The large figure card: one number, two actions, and a row of small tiles. */
export function HeroCard({ label, value, delta, note, primary, secondary, tilesTitle, tilesNote, tiles, emptyTiles, className }) {
  return (
    <Widget className={className}>
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-3xl font-semibold sm:text-4xl">{value}</p>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
        {delta && <span className="rounded-full bg-accent/15 px-2 py-0.5 font-semibold text-accent-ink">{delta}</span>}
        {note}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link to={primary.to} className={`${actionClass} bg-ink text-page hover:opacity-90`}>
          {primary.label}
        </Link>
        <Link to={secondary.to} className={`${actionClass} border border-line bg-shell hover:border-primary`}>
          {secondary.label}
        </Link>
      </div>

      <div className="mt-4 flex-1 rounded-2xl bg-shell p-3">
        <p className="mb-2 text-sm font-medium">
          {tilesTitle} <span className="font-normal text-muted">{tilesNote}</span>
        </p>
        {tiles.length ? (
          <ul className="grid grid-cols-3 gap-2">
            {tiles.map((tile) => (
              <li key={tile.key}>
                <Link to={tile.to} className="block h-full rounded-xl border border-line bg-card p-2.5 hover:border-primary">
                  <span className="line-clamp-2 block break-words text-xs font-medium">{tile.title}</span>
                  <span className="mt-1 block truncate font-display text-base font-semibold">{tile.value}</span>
                  <span className="block truncate text-[0.7rem] text-muted">{tile.caption}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted">{emptyTiles}</p>
        )}
      </div>
    </Widget>
  )
}

/** One of the four small counts. `accent` is the filled indigo tile. */
export function StatTile({ label, value, to, icon, added, records, note, accent = false }) {
  const addedCount = added ?? (records ? addedThisMonth(records) : null)
  const soft = accent ? 'text-white/85' : 'text-muted'

  return (
    <Link to={to} className={`@container flex min-h-36 min-w-0 flex-col justify-between gap-3 rounded-2xl p-3.5 ${accent ? 'accent-card' : 'bg-shell hover:bg-shell/60'}`}>
      {/* A narrow tile puts the icon above its label, so a long label is never squeezed. */}
      <span className="flex flex-col-reverse items-start gap-2 @[9.25rem]:flex-row @[9.25rem]:justify-between @[9.25rem]:gap-1">
        <span className="max-w-full truncate text-[0.8125rem] font-medium leading-5">{label}</span>
        <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${accent ? 'bg-white/20' : 'bg-card'}`}>
          <Icon name={icon} size={15} />
        </span>
      </span>
      <span>
        <span className="block font-display text-3xl font-semibold">{value ?? '–'}</span>
        <span className={`mt-1 flex flex-wrap items-center gap-1.5 text-xs ${soft}`}>
          {addedCount === null ? (
            note
          ) : (
            <>
              <span className={`rounded-full px-2 py-0.5 font-semibold ${accent ? 'bg-white/20' : addedCount ? 'bg-accent/15 text-accent-ink' : 'bg-card'}`}>
                +{addedCount}
              </span>
              this month
            </>
          )}
        </span>
      </span>
    </Link>
  )
}

/** A filled bar with a striped remainder. */
export function ProgressCard({ title, done, total, leftText, rightText, children }) {
  const share = total ? Math.round((done / total) * 100) : 0
  return (
    <Widget title={title}>
      <div
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="hatch h-3 overflow-hidden rounded-full"
      >
        <div className="bar-grow h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
      </div>
      <p className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
        <span>{leftText}</span>
        <span>{rightText}</span>
      </p>
      {children}
    </Widget>
  )
}
