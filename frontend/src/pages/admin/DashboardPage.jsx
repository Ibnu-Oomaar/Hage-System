import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import Icon from '../../components/common/Icon.jsx'
import VerifiedTick from '../../components/common/VerifiedTick.jsx'
import ActivityChart from '../../components/dashboard/ActivityChart.jsx'
import ActivityTable from '../../components/dashboard/ActivityTable.jsx'
import { Greeting, HeroCard, ProgressCard, StatTile, Widget } from '../../components/dashboard/Widgets.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { ErrorState } from '../../components/feedback/States.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { fetchAdminDashboard } from '../../redux/admin/adminDashboardSlice.js'
import { selectAdminProfile } from '../../redux/admin/adminSelectors.js'
import { plural, truncate } from '../../utils/format.js'
import { nameOf } from '../../utils/person.js'
import { referenceOf } from '../../utils/reference.js'
import { addedThisMonth } from '../../utils/series.js'

const CATALOG = ['universities', 'departments', 'faculties', 'careerPaths', 'questions', 'advisors']

const TILES = [
  ['universities', 'Universities', '/admin/universities', 'building'],
  ['departments', 'Departments', '/admin/departments', 'layers'],
  ['faculties', 'Faculties', '/admin/faculties', 'book'],
  ['careerPaths', 'Career paths', '/admin/career-paths', 'briefcase'],
]

/* How each kind of record is shown in the table. `search` marks lists that accept `?search=`. */
const KINDS = [
  { key: 'students', type: 'Students', prefix: 'STU', icon: 'user', to: '/admin/users', search: true },
  { key: 'universities', type: 'Universities', prefix: 'UNI', icon: 'building', to: '/admin/universities', search: true },
  { key: 'departments', type: 'Departments', prefix: 'DEP', icon: 'layers', to: '/admin/departments', search: true },
  { key: 'faculties', type: 'Faculties', prefix: 'FAC', icon: 'book', to: '/admin/faculties', search: true },
  { key: 'careerPaths', type: 'Career paths', prefix: 'CAR', icon: 'briefcase', to: '/admin/career-paths', search: true },
  { key: 'questions', type: 'Questions', prefix: 'QST', icon: 'checklist', to: '/admin/assessment-questions' },
  { key: 'advisors', type: 'Advisors', prefix: 'ADV', icon: 'users', to: '/admin/advisors', search: true },
]

const activityRows = (data) =>
  KINDS.flatMap((kind) =>
    (data[kind.key]?.items ?? []).map((item) => {
      const student = kind.key === 'students'
      const name = student ? nameOf(item) || item.email : truncate(item.name || '', 80)
      const term = student ? item.email : item.name
      return {
        key: item._id,
        reference: referenceOf(kind.prefix, item._id),
        icon: kind.icon,
        name,
        extra: student ? <VerifiedTick show={item.isEmailVerified} size={14} /> : null,
        type: kind.type,
        detail: student ? item.email : item.city || '',
        status: item.status,
        date: item.createdAt,
        to: kind.search && term ? `${kind.to}?search=${encodeURIComponent(term)}` : kind.to,
      }
    }),
  )

function Shortcut({ to, icon, title, detail, className }) {
  return (
    <Link to={to} className={`flex min-w-0 flex-col justify-between gap-6 rounded-2xl p-4 ${className}`}>
      <Icon name={icon} />
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-white/80">{detail}</span>
      </span>
    </Link>
  )
}

export default function DashboardPage() {
  useDocumentTitle('Admin dashboard')
  const dispatch = useDispatch()
  const profile = useSelector(selectAdminProfile)
  const { status, data, error } = useSelector((state) => state.adminDashboard)

  const load = useCallback(() => {
    dispatch(fetchAdminDashboard())
  }, [dispatch])
  useEffect(load, [load])

  const greeting = <Greeting name={profile?.firstName} art="advisors">You have full access to everything in HAGE.</Greeting>

  if (status === 'failed') return <>{greeting}<ErrorState error={error} onRetry={load} /></>
  if (!data) return <>{greeting}<LoadingBlock /></>

  const students = data.students
  const newStudents = students ? addedThisMonth(students.items) : 0
  const loaded = CATALOG.map((key) => data[key]).filter(Boolean)
  const records = loaded.reduce((sum, item) => sum + item.total, 0)
  const active = loaded.reduce((sum, item) => sum + item.active, 0)
  const count = (item, word) => (item ? `${item.active} active ${word}` : 'Could not be counted')

  return (
    <>
      {greeting}

      <div className="stagger grid gap-4 lg:grid-cols-2 xl:grid-cols-12">
        <HeroCard
          className="xl:col-span-4"
          label="Students"
          value={students?.total ?? '–'}
          delta={students ? `+${newStudents}` : null}
          note={students ? 'registered this month' : 'Could not be counted'}
          primary={{ to: '/admin/users', label: 'Manage students' }}
          secondary={{ to: '/admin/universities', label: 'Universities' }}
          tilesTitle="Catalog"
          tilesNote={plural(records, 'record')}
          emptyTiles="The catalog could not be loaded."
          tiles={TILES.slice(0, 3)
            .filter(([key]) => data[key])
            .map(([key, label, to]) => ({ key, title: label, value: data[key].total, caption: `${data[key].active} active`, to }))}
        />

        <Widget className="xl:col-span-4">
          <div className="grid flex-1 grid-cols-2 gap-3">
            {TILES.map(([key, label, to, icon], index) => (
              <StatTile
                key={key}
                accent={index === 0}
                label={label}
                icon={icon}
                to={to}
                value={data[key]?.total}
                records={data[key]?.items}
                note="Could not be counted"
              />
            ))}
          </div>
        </Widget>

        <ActivityChart
          className="lg:col-span-2 xl:col-span-4"
          title="Growth"
          hint="Students and faculties added over time"
          heading="Students and faculties added over time"
          series={[
            { name: 'Students', records: data.students?.items },
            { name: 'Faculties', records: data.faculties?.items },
          ]}
        />

        <div className="grid content-start gap-4 lg:col-span-2 lg:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
          <ProgressCard
            title="Active records"
            done={active}
            total={records}
            leftText={`${active} active`}
            rightText={`of ${plural(records, 'record')}`}
          />
          <Widget title="Guidance">
            <div className="grid grid-cols-2 gap-2">
              <Shortcut
                to="/admin/assessment-questions"
                icon="checklist"
                title="Assessment questions"
                detail={count(data.questions, 'questions')}
                className="ink-card"
              />
              <Shortcut to="/admin/advisors" icon="users" title="Career advisors" detail={count(data.advisors, 'advisors')} className="accent-card" />
            </div>
          </Widget>
        </div>

        <ActivityTable
          className="lg:col-span-2 xl:col-span-8"
          title="Recent activities"
          rows={activityRows(data)}
          types={KINDS.map((kind) => kind.type)}
          emptyText="Records you add are listed here."
        />
      </div>
    </>
  )
}
