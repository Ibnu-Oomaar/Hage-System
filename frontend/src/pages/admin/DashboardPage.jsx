import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import AreaChart from '../../components/charts/AreaChart.jsx'
import BarList from '../../components/charts/BarList.jsx'
import Donut from '../../components/charts/Donut.jsx'
import Panel from '../../components/charts/Panel.jsx'
import Segmented from '../../components/charts/Segmented.jsx'
import StatCard from '../../components/charts/StatCard.jsx'
import { StatusBadge } from '../../components/common/Badge.jsx'
import Button from '../../components/common/Button.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { ErrorState } from '../../components/feedback/States.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { fetchAdminDashboard } from '../../redux/admin/adminDashboardSlice.js'
import { RANGES, seriesFor } from '../../utils/series.js'

const TILES = [
  ['students', 'Students', '/admin/users', 'user'],
  ['universities', 'Universities', '/admin/universities', 'building'],
  ['faculties', 'Faculties', '/admin/faculties', 'book'],
  ['careerPaths', 'Career paths', '/admin/career-paths', 'briefcase'],
]

const SERIES = [
  { value: 'students', label: 'Students', unit: 'new students' },
  { value: 'faculties', label: 'Faculties', unit: 'faculties added' },
  { value: 'universities', label: 'Universities', unit: 'universities added' },
]

const OTHER_TOTALS = [
  ['departments', 'Departments', '/admin/departments'],
  ['questions', 'Assessment questions', '/admin/assessment-questions'],
  ['advisors', 'Career advisors', '/admin/advisors'],
]

const unavailable = <p className="text-sm text-danger">This list could not be loaded.</p>
const empty = (text) => <p className="text-sm text-muted">{text}</p>

function Growth({ data }) {
  const [series, setSeries] = useState('students')
  const [range, setRange] = useState('6m')
  const chosen = SERIES.find((item) => item.value === series)
  const records = data[series]?.items

  return (
    <Panel
      icon="trend"
      title="Growth"
      className="xl:col-span-2"
      action={
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Segmented label="What to chart" options={SERIES} value={series} onChange={setSeries} />
          <select
            aria-label="Period"
            className="field-control !w-auto !rounded-full !py-1.5 text-xs"
            value={range}
            onChange={(event) => setRange(event.target.value)}
          >
            {RANGES.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>
      }
    >
      {records ? (
        <AreaChart data={seriesFor(records, range)} unit={chosen.unit} caption={`${chosen.label} added over time`} />
      ) : (
        unavailable
      )}
    </Panel>
  )
}

/** The two universities with the most faculties, and everyone else together. */
function facultyShares(faculties) {
  const counts = faculties.reduce((map, item) => {
    const name = item.universityName || 'No university'
    return map.set(name, (map.get(name) || 0) + 1)
  }, new Map())
  const sorted = [...counts].sort((a, b) => b[1] - a[1])
  const named = sorted.slice(0, 2).map(([label, value], index) => ({ label, value, color: `var(--chart-${index + 1})` }))
  const others = sorted.slice(2).reduce((sum, [, value]) => sum + value, 0)
  return others ? [...named, { label: 'Others', value: others, color: 'var(--chart-other)' }] : named
}

function UniversityTable({ universities, departments, faculties }) {
  const count = (list, id) => (list ? list.filter((item) => item.university === id).length : '–')
  const rows = universities
    .map((item) => ({ ...item, departments: count(departments, item._id), faculties: count(faculties, item._id) }))
    .sort((a, b) => Number(b.faculties) - Number(a.faculties))
    .slice(0, 5)

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted">
          <tr className="border-b border-line">
            <th className="w-full pb-2 font-medium">University</th>
            <th className="pb-2 pl-3 text-right font-medium" title="Departments">Depts</th>
            <th className="pb-2 pl-3 text-right font-medium">Faculties</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((item) => (
            <tr key={item._id}>
              <th scope="row" className="w-full max-w-0 py-2.5 font-medium">
                <span className="block truncate">{item.name}</span>
                <span className="block truncate text-xs font-normal text-muted">{item.city}</span>
              </th>
              <td className="py-2.5 pl-3 text-right tabular-nums">{item.departments}</td>
              <td className="py-2.5 pl-3 text-right tabular-nums">{item.faculties}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function DashboardPage() {
  useDocumentTitle('Admin dashboard')
  const dispatch = useDispatch()
  const { status, data, error } = useSelector((state) => state.adminDashboard)

  const load = useCallback(() => {
    dispatch(fetchAdminDashboard())
  }, [dispatch])
  useEffect(load, [load])

  const header = (
    <PageHeader
      title="Dashboard"
      description="You have full access to everything in HAGE."
      actions={
        <>
          <Button variant="secondary" icon="refresh" loading={status === 'loading'} onClick={load}>Refresh</Button>
          <Button to="/admin/universities" variant="dark">Manage universities</Button>
        </>
      }
    />
  )

  if (status === 'failed') return <>{header}<ErrorState error={error} onRetry={load} /></>
  if (!data) return <>{header}<LoadingBlock /></>

  const faculties = data.faculties?.items
  const shares = faculties?.length ? facultyShares(faculties) : null

  return (
    <>
      {header}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {TILES.map(([key, label, to, icon], index) => (
          <StatCard
            key={key}
            icon={icon}
            label={label}
            to={to}
            value={data[key]?.total}
            records={data[key]?.items}
            note="Could not be counted"
            inverted={index === 0}
          />
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Growth data={data} />
        <Panel icon="layers" title="Faculties by university">
          {shares ? (
            <Donut segments={shares} total={faculties.length} label="faculties" />
          ) : faculties ? (
            empty('No faculties have been added yet.')
          ) : (
            unavailable
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel icon="building" title="Universities" to="/admin/universities">
          {!data.universities ? (
            unavailable
          ) : data.universities.items.length ? (
            <UniversityTable
              universities={data.universities.items}
              departments={data.departments?.items}
              faculties={faculties}
            />
          ) : (
            empty('No universities have been added yet.')
          )}
        </Panel>

        <Panel icon="users" title="Newest students" to="/admin/users">
          {!data.students ? (
            unavailable
          ) : data.students.items.length ? (
            <ul className="space-y-3">
              {data.students.items.slice(0, 5).map((item) => (
                <li key={item._id}>
                  <Link to={`/admin/users?search=${encodeURIComponent(item.email)}`} className="flex items-center gap-3 hover:text-primary">
                    <span
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                      style={{ background: 'color-mix(in srgb, var(--brand-teal) 18%, transparent)' }}
                      aria-hidden="true"
                    >
                      {`${item.firstName?.[0] || ''}${item.lastName?.[0] || ''}`.toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{[item.firstName, item.lastName].filter(Boolean).join(' ')}</span>
                      <span className="block truncate text-xs text-muted">{item.email}</span>
                    </span>
                    <StatusBadge status={item.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            empty('No students have registered yet.')
          )}
        </Panel>

        <Panel icon="checklist" title="Also in HAGE" className="lg:col-span-2 xl:col-span-1">
          <BarList
            items={OTHER_TOTALS.map(([key, label, to]) => ({
              key,
              label,
              to,
              value: data[key]?.active,
              display: data[key] ? `${data[key].active} of ${data[key].total} active` : 'Could not be counted',
            }))}
            max={Math.max(1, ...OTHER_TOTALS.map(([key]) => data[key]?.total ?? 0))}
          />
        </Panel>
      </div>
    </>
  )
}
