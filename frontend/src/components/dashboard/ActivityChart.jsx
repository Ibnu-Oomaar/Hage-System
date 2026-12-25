import { useState } from 'react'
import { seriesFor } from '../../utils/series.js'
import StackedBars from '../charts/StackedBars.jsx'
import { Widget } from './Widgets.jsx'

const PERIODS = [
  { value: '6m', label: '6 months' },
  { value: '12m', label: '12 months' },
]

/** `series` are { name, records } where every record has `createdAt`, or null if it did not load. */
export default function ActivityChart({ title, hint, heading, series, className }) {
  const [range, setRange] = useState('6m')
  const loaded = series.every((item) => item.records)
  const data = loaded ? series.map((item) => ({ name: item.name, points: seriesFor(item.records, range) })) : []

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
          labels={data[0].points.map((point) => point.label)}
          series={data.map((item) => ({ name: item.name, values: item.points.map((point) => point.value) }))}
        />
      ) : (
        <p className="text-sm text-danger">This chart could not be loaded.</p>
      )}
    </Widget>
  )
}
