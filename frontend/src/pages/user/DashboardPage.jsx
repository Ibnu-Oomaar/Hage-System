import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import AreaChart from '../../components/charts/AreaChart.jsx'
import BarList from '../../components/charts/BarList.jsx'
import Panel from '../../components/charts/Panel.jsx'
import Segmented from '../../components/charts/Segmented.jsx'
import StatCard from '../../components/charts/StatCard.jsx'
import { StatusBadge } from '../../components/common/Badge.jsx'
import Button from '../../components/common/Button.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { ErrorState } from '../../components/feedback/States.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { fetchAssessmentAvailability } from '../../redux/user/assessmentSlice.js'
import { loadDashboard } from '../../redux/user/userDashboardSlice.js'
import { selectUserProfile } from '../../redux/user/userSelectors.js'
import { formatDate, plural } from '../../utils/format.js'
import { RANGES, seriesFor } from '../../utils/series.js'

/** The single most useful thing to do next, worked out from what exists. */
function nextStep({ assessments, recommendations, saved }, canAssess) {
  const unfinished = assessments.data?.items.find((item) => item.status === 'IN_PROGRESS')

  if (unfinished && canAssess) {
    return { text: 'You started an assessment and have not completed it.', to: `/assessment/${unfinished._id}`, action: 'Continue assessment' }
  }
  if (!recommendations.data?.items.length) {
    const completed = assessments.data?.items.find((item) => item.status === 'COMPLETED')
    if (completed) {
      return { text: 'Your assessment is complete. Ask HAGE which faculties fit it.', to: `/assessment/${completed._id}`, action: 'Open your results' }
    }
    return canAssess
      ? { text: 'The assessment is the basis for your faculty recommendations.', to: '/assessment', action: 'Start assessment' }
      : { text: 'List your interests and strengths to get faculty suggestions.', to: '/guidance', action: 'Open AI guidance' }
  }
  if (!saved.data?.items.length) {
    return { text: 'Save the faculties that interest you, so they are easy to compare.', to: '/recommendations', action: 'See recommendations' }
  }
  return { text: 'Look at your saved faculties side by side before you decide.', to: '/compare', action: 'Compare faculties' }
}

const SERIES = [
  { value: 'assessments', label: 'Assessments', unit: 'assessments' },
  { value: 'recommendations', label: 'Recommendations', unit: 'recommendations' },
  { value: 'conversations', label: 'Chats', unit: 'chats started' },
]

const itemsOf = (section) => section.data?.items ?? section.data ?? null
const empty = (text) => <p className="text-sm text-muted">{text}</p>
const failed = (section) => <p className="text-sm text-danger">{section.error.message}</p>
const row = 'flex items-center justify-between gap-3 py-2.5 text-sm hover:text-primary'

function Activity({ sections }) {
  const [series, setSeries] = useState('assessments')
  const [range, setRange] = useState('6m')
  const chosen = SERIES.find((item) => item.value === series)
  const section = sections[series]
  const records = itemsOf(section)

  return (
    <Panel
      icon="trend"
      title="Your activity"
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
        <AreaChart data={seriesFor(records, range)} unit={chosen.unit} caption={`${chosen.label} over time`} />
      ) : (
        failed(section)
      )}
    </Panel>
  )
}

function MatchScores({ section }) {
  const latest = section.data?.items[0]
  const matches = (latest?.recommendedFaculties ?? [])
    .filter((entry) => entry.faculty && typeof entry.matchPercentage === 'number')
    .slice(0, 5)

  return (
    <Panel icon="spark" title="Latest match scores" to="/recommendations">
      {section.error ? (
        failed(section)
      ) : matches.length ? (
        <>
          <p className="mb-4 text-xs text-muted">From {formatDate(latest.createdAt)}. A score compares your words with a faculty description.</p>
          <BarList
            max={100}
            items={matches.map((entry) => ({
              key: entry.faculty._id,
              label: entry.faculty.name,
              value: entry.matchPercentage,
              display: `${entry.matchPercentage}%`,
              to: `/recommendations/${latest._id}`,
            }))}
          />
        </>
      ) : (
        empty('No recommendations yet.')
      )}
    </Panel>
  )
}

export default function DashboardPage() {
  useDocumentTitle('Dashboard')
  const dispatch = useDispatch()
  const profile = useSelector(selectUserProfile)
  const { status, sections } = useSelector((state) => state.userDashboard)
  const assessmentAvailability = useSelector((state) => state.assessment.availability)

  const load = useCallback(() => dispatch(loadDashboard()), [dispatch])
  useEffect(() => {
    load()
  }, [load])
  useEffect(() => {
    dispatch(fetchAssessmentAvailability())
  }, [dispatch])

  if (status === 'failed') return <ErrorState onRetry={load} />
  if (!sections) return <LoadingBlock label="Loading your dashboard…" />

  const { assessments, recommendations, saved, conversations } = sections
  const next = nextStep(sections, assessmentAvailability?.isAvailable === true)
  const savedCount = saved.data?.pagination.total

  return (
    <>
      <PageHeader
        title={`Hello, ${profile?.firstName || 'there'}`}
        description={next.text}
        actions={<Button to={next.to} variant="dark">{next.action}</Button>}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          inverted
          icon="checklist"
          label="Assessments"
          to="/assessment"
          value={assessments.data?.pagination.total}
          records={assessments.data?.items}
          note="Could not be loaded"
        />
        <StatCard
          icon="spark"
          label="Recommendations"
          to="/recommendations"
          value={recommendations.data?.pagination.total}
          records={recommendations.data?.items}
          note="Could not be loaded"
        />
        <StatCard
          icon="bookmark"
          label="Saved faculties"
          to="/saved-faculties"
          value={savedCount}
          note={savedCount === undefined ? 'Could not be loaded' : savedCount > 1 ? 'Ready to compare' : 'Save two to compare them'}
        />
        <StatCard
          icon="chat"
          label="AI chats"
          to="/chat"
          value={conversations.data?.length}
          records={conversations.data ?? undefined}
          note="Could not be loaded"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Activity sections={sections} />
        <MatchScores section={recommendations} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel icon="bookmark" title="Saved faculties" to="/saved-faculties">
          {saved.error ? (
            failed(saved)
          ) : saved.data.items.some((item) => item.faculty) ? (
            <ul className="divide-y divide-line">
              {saved.data.items.filter((item) => item.faculty).map((item) => (
                <li key={item._id}>
                  <Link to={`/faculties/${item.faculty._id}`} className={row}>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.faculty.name}</span>
                      <span className="block truncate text-xs text-muted">{item.faculty.department?.university?.name}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            empty('Nothing saved yet.')
          )}
        </Panel>

        <Panel icon="checklist" title="Assessment history" to="/assessment">
          {assessments.error ? (
            failed(assessments)
          ) : assessments.data.items.length ? (
            <ul className="divide-y divide-line">
              {assessments.data.items.slice(0, 5).map((item) => (
                <li key={item._id}>
                  <Link to={`/assessment/${item._id}`} className={row}>
                    <span>
                      {formatDate(item.createdAt)}
                      <span className="block text-xs text-muted">{plural(item.answers?.length || 0, 'answer')}</span>
                    </span>
                    <StatusBadge status={item.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            empty('You have not started an assessment.')
          )}
        </Panel>

        <Panel icon="chat" title="Recent AI chats" to="/chat" className="lg:col-span-2 xl:col-span-1">
          {conversations.error ? (
            failed(conversations)
          ) : conversations.data.length ? (
            <ul className="divide-y divide-line">
              {conversations.data.slice(0, 5).map((item) => (
                <li key={item._id}>
                  <Link to={`/chat/${item._id}`} className={row}>
                    <span className="min-w-0 truncate">{item.title}</span>
                    <span className="shrink-0 text-xs text-muted">{formatDate(item.lastMessageAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            empty('No conversations yet.')
          )}
        </Panel>
      </div>
    </>
  )
}
