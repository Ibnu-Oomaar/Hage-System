/*
 * Turns the creation dates of real records into the numbers the dashboard
 * charts draw. Nothing here estimates or fills in data.
 */
export const RANGES = [
  { value: '30d', label: 'Last 30 days' },
  { value: '6m', label: 'Last 6 months' },
  { value: '12m', label: 'Last 12 months' },
]

const dayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const monthLabel = new Intl.DateTimeFormat('en-GB', { month: 'short' })
const monthYearLabel = new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit' })

export function bucketsFor(range, now = new Date()) {
  const year = now.getFullYear()
  const month = now.getMonth()

  if (range === '30d') {
    const day = now.getDate()
    return Array.from({ length: 30 }, (_, index) => {
      const start = new Date(year, month, day - 29 + index)
      return { start, end: new Date(year, month, day - 28 + index), label: dayLabel.format(start) }
    })
  }

  const months = range === '12m' ? 12 : 6
  const format = months === 12 ? monthYearLabel : monthLabel
  return Array.from({ length: months }, (_, index) => {
    const start = new Date(year, month - months + 1 + index, 1)
    return { start, end: new Date(year, month - months + 2 + index, 1), label: format.format(start) }
  })
}

export function countPerBucket(records, buckets) {
  const times = records.map((record) => new Date(record.createdAt).getTime())
  return buckets.map(({ start, end }) => times.filter((time) => time >= start.getTime() && time < end.getTime()).length)
}

export const seriesFor = (records, range) => {
  const buckets = bucketsFor(range)
  const values = countPerBucket(records, buckets)
  return buckets.map((bucket, index) => ({ label: bucket.label, value: values[index] }))
}

export function addedThisMonth(records, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
  return records.filter((record) => new Date(record.createdAt).getTime() >= start).length
}
