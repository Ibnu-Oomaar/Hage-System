import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDateTime, humanize } from '../../utils/format.js'
import Icon from '../common/Icon.jsx'
import { Widget } from './Widgets.jsx'

const SHOWN = 6

const DOTS = {
  ACTIVE: 'bg-accent',
  COMPLETED: 'bg-accent',
  ACCEPTED: 'bg-accent',
  SAVED: 'bg-accent',
  GENERATED: 'bg-primary',
  VIEWED: 'bg-muted',
  INACTIVE: 'bg-muted',
  IN_PROGRESS: 'bg-warning',
  SUSPENDED: 'bg-warning',
  REJECTED: 'bg-danger',
  DELETED: 'bg-danger',
}

function Status({ value }) {
  return (
    <span className="flex items-center gap-1.5 text-xs">
      <span className={`size-1.5 rounded-full ${DOTS[value] || 'bg-muted'}`} aria-hidden="true" />
      {humanize(value)}
    </span>
  )
}

/**
 * The newest records, searchable and filtered by type.
 * rows: { key, reference, icon, name, extra, type, detail, status, date, to }
 */
export default function ActivityTable({ title, rows, types, emptyText, className }) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const text = query.trim().toLowerCase()
  const matches = rows
    .filter((row) => (!type || row.type === type) && (!text || `${row.reference} ${row.name} ${row.type}`.toLowerCase().includes(text)))
    .sort((a, b) => new Date(b.date) - new Date(a.date))

  return (
    <Widget
      title={title}
      className={className}
      action={
        <div className="flex flex-wrap gap-2">
          <label className="relative">
            <span className="sr-only">Search {title.toLowerCase()}</span>
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
              <Icon name="search" size={15} />
            </span>
            <input
              type="search"
              className="h-10 w-full rounded-full border border-line bg-card pl-9 pr-3 text-sm sm:w-56"
              placeholder="Search"
              value={query}
              maxLength={100}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <select
            aria-label="Filter by type"
            className="h-10 rounded-full border border-line bg-card px-3 text-sm"
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <option value="">All types</option>
            {types.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
      }
    >
      {matches.length ? (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-shell text-xs text-muted">
                <tr>
                  <th scope="col" className="hidden px-3 py-3 font-medium md:table-cell">Reference</th>
                  <th scope="col" className="w-full px-3 py-3 font-medium">Activity</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium 2xl:table-cell">Detail</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium sm:table-cell">Status</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium sm:table-cell">Date</th>
                  <th scope="col" className="px-3 py-3"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {matches.slice(0, SHOWN).map((row) => (
                  <tr key={row.key} className="hover:bg-shell">
                    <td className="hidden whitespace-nowrap px-3 py-3 text-xs text-muted md:table-cell">{row.reference}</td>
                    {/* max-w-0 with w-full lets long names truncate instead of widening the table. */}
                    <td className="w-full max-w-0 px-3 py-3">
                      <span className="flex items-center gap-2.5">
                        <span className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-shell text-primary sm:flex">
                          <Icon name={row.icon} size={15} />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1">
                            <span className="min-w-0 break-words font-medium sm:truncate">{row.name}</span>
                            {row.extra}
                          </span>
                          <span className="block truncate text-xs text-muted">{row.type}</span>
                          {/* Phones have no room for a status column, so it sits under the name. */}
                          <span className="mt-1 block sm:hidden">
                            <Status value={row.status} />
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="hidden max-w-48 truncate px-3 py-3 2xl:table-cell">{row.detail}</td>
                    <td className="hidden whitespace-nowrap px-3 py-3 sm:table-cell">
                      <Status value={row.status} />
                    </td>
                    <td className="hidden whitespace-nowrap px-3 py-3 text-xs sm:table-cell">{formatDateTime(row.date)}</td>
                    <td className="px-2 py-2">
                      <Link to={row.to} className="flex size-8 items-center justify-center rounded-full hover:bg-card" aria-label={`Open ${row.name}`} title="Open">
                        <Icon name="dots" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {matches.length > SHOWN && (
            <p className="mt-2 text-xs text-muted">The {SHOWN} newest of {matches.length}.</p>
          )}
        </>
      ) : (
        <p className="text-sm text-muted">{rows.length ? 'Nothing matches that search.' : emptyText}</p>
      )}
    </Widget>
  )
}
