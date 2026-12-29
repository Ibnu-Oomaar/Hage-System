import { useState } from 'react'
import { seriesFor } from '../../utils/series.js'
import StackedBars from '../charts/StackedBars.jsx'
import { Widget } from './Widgets.jsx'

const PERIODS = [
  { value: '6m', label: '6 months' },
  { value: '12m', label: '12 months' },
]

/** `series` can use server-aggregated monthly counts or in-memory records. */
export default function ActivityChart({ title, hint, heading, series, className }) {
  const [range, setRange] = useState('6m')
  const loaded = series.every((item) => Array.isArray(item.monthly) || Array.isArray(item.records))
  const monthCount = range === '12m' ? 12 : 6
  const now = new Date()
  const formatter = new Intl.DateTimeFormat('en-GB', monthCount === 12 ? { month: 'short', year: '2-digit' } : { month: 'short' })
  const months = Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - monthCount + index + 1, 1, 12)
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: formatter.format(date),
    }
  })
  const data = loaded
    ? series.map((item) => {
        if (Array.isArray(item.monthly)) {
          const counts = new Map(item.monthly.map((entry) => [entry.month, entry.count]))
          return { name: item.name, points: months.map((month) => ({ label: month.label, value: counts.get(month.key) || 0 })) }
        }
        return { name: item.name, points: seriesFor(item.records, range) }
      })
    : []

  return (
    <Widget
      title={title}
      hint={hint}
      className={className}
      action={
        <select
          aria-label="Period"
          className="field-control !w-auto !rounded-full !py-1.5 text-xs"
          value={range}
          onChange={(event) => setRange(event.target.value)}
        >
          {PERIODS.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
      }
    >
      {loaded ? (
        <StackedBars
          caption={heading}
          labels={months.map((month) => month.label)}
          series={data.map((item) => ({ name: item.name, values: item.points.map((point) => point.value) }))}
        />
      ) : (
        <p className="text-sm text-danger">This chart could not be loaded.</p>
      )}
    </Widget>
  )
}
