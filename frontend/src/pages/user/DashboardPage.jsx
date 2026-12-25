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
import { isCatalogEnabled } from '../../constants/catalog.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { loadDashboard } from '../../redux/user/userDashboardSlice.js'
import { selectUserProfile } from '../../redux/user/userSelectors.js'
import { formatDate, plural } from '../../utils/format.js'
import { nameOf } from '../../utils/person.js'
import { referenceOf } from '../../utils/reference.js'

/** The single most useful thing to do next, worked out from what exists. */
function nextStep({ assessments, recommendations, saved }) {
  const unfinished = assessments.data?.items.find((item) => item.status === 'IN_PROGRESS')
  const canAssess = isCatalogEnabled('assessmentQuestions')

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
      : { text: 'List your interests and strengths to get faculty suggestions.', to: '/guidance', action: 'Get suggestions' }
  }
  if (!saved.data?.items.length) {
    return { text: 'Save the faculties that interest you, so they are easy to compare.', to: '/recommendations', action: 'See recommendations' }
  }
  return { text: 'Look at your saved faculties side by side before you decide.', to: '/compare', action: 'Compare faculties' }
}

/** The path from no information to a decision, as far as the records show. */
function pathSteps({ assessments, recommendations, saved }) {
  const recommended = recommendations.data?.items ?? []
  const savedTotal = saved.data?.pagination.total ?? 0
  return [
    ['Complete an assessment', assessments.data?.items.some((item) => item.status === 'COMPLETED')],
    ['Get faculty recommendations', recommended.length > 0],
    ['Save a faculty', savedTotal >= 1],
    ['Save a second one to compare', savedTotal >= 2],
    ['Mark the recommendation that fits', recommended.some((item) => item.status === 'ACCEPTED')],
  ]
}

const matchesOf = (recommendation) =>
  (recommendation?.recommendedFaculties ?? [])
    .filter((entry) => entry.faculty && typeof entry.matchPercentage === 'number')
    .sort((a, b) => b.matchPercentage - a.matchPercentage)

function activityRows({ assessments, recommendations, saved, conversations }) {
  return [
    ...(assessments.data?.items ?? []).map((item) => ({
      key: item._id,
      reference: referenceOf('ASM', item._id),
      icon: 'checklist',
      name: 'Assessment',
      type: 'Assessments',
      detail: plural(item.answers?.length || 0, 'answer'),
      status: item.status,
      date: item.createdAt,
      to: `/assessment/${item._id}`,
    })),
    ...(recommendations.data?.items ?? []).map((item) => {
      const top = matchesOf(item)[0]
      return {
        key: item._id,
        reference: referenceOf('REC', item._id),
        icon: 'spark',
        name: top?.faculty.name || 'Faculty recommendations',
        type: 'Recommendations',
        detail: top ? `${top.matchPercentage}% match` : '',
        status: item.status,
        date: item.createdAt,
        to: `/recommendations/${item._id}`,
      }
    }),
    ...(saved.data?.items ?? [])
      .filter((item) => item.faculty)
      .map((item) => ({
        key: item._id,
        reference: referenceOf('SAV', item._id),
        icon: 'bookmark',
        name: item.faculty.name,
        type: 'Saved faculties',
        detail: item.faculty.department?.university?.name,
        status: 'SAVED',
        date: item.createdAt,
        to: `/faculties/${item.faculty._id}`,
      })),
    ...(conversations.data ?? []).map((item) => ({
      key: item._id,
      reference: referenceOf('CHT', item._id),
      icon: 'chat',
      name: item.title,
      type: 'AI chats',
      detail: 'Conversation',
      status: 'ACTIVE',
      date: item.lastMessageAt || item.createdAt,
      to: `/chat/${item._id}`,
    })),
  ]
}

/* The student's own details, and the way to a human advisor. */
function AccountCard({ profile }) {
  const advisorsOpen = isCatalogEnabled('careerAdvisors')

  return (
    <Widget
      title="My account"
      action={
        <Link to="/profile" className="rounded-full bg-shell px-4 py-2 text-xs font-medium hover:text-primary">
          View profile
        </Link>
      }
    >
      <div className="grid grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-2">
        <div className="ink-card min-w-0 rounded-2xl p-4">
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#10182f]">
            {profile?.status === 'ACTIVE' ? 'Active' : 'Account'}
          </span>
          <p className="mt-6 flex items-center gap-1.5 font-semibold">
            <span className="truncate">{nameOf(profile)}</span>
            <VerifiedTick show={profile?.isEmailVerified} />
          </p>
          <p className="truncate text-xs text-white/70">{profile?.email}</p>
          <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs">
            <div>
              <dt className="text-white/60">Member since</dt>
              <dd>{formatDate(profile?.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-white/60">Signs in with</dt>
              <dd>{profile?.authProvider === 'GOOGLE' ? 'Google' : 'Email'}</dd>
            </div>
          </dl>
        </div>
        <Link to="/career-advisors" className="accent-card flex min-w-0 flex-col justify-between gap-6 rounded-2xl p-4">
          <Icon name="users" />
          <span>
            <span className="block text-sm font-semibold">Career advisors</span>
            <span className="block text-xs text-white/85">{advisorsOpen ? 'Talk to a person' : 'Not open yet'}</span>
          </span>
        </Link>
      </div>
    </Widget>
  )
}

export default function DashboardPage() {
  useDocumentTitle('Dashboard')
  const dispatch = useDispatch()
  const profile = useSelector(selectUserProfile)
  const { status, sections } = useSelector((state) => state.userDashboard)

  const load = useCallback(() => dispatch(loadDashboard()), [dispatch])
  useEffect(() => {
    load()
  }, [load])

  if (status === 'failed') return <ErrorState onRetry={load} />
  if (!sections) return <LoadingBlock label="Loading your dashboard…" />

  const { assessments, recommendations, saved, conversations } = sections
  const next = nextStep(sections)
  const steps = pathSteps(sections)
  const done = steps.filter(([, complete]) => complete).length
  const remaining = steps.find(([, complete]) => !complete)
  // Scores and recommendations come from the assessment, which the server may not offer yet.
  const canAssess = isCatalogEnabled('assessmentQuestions')
  const blocked = !canAssess && !steps[0][1]
  let ahead = 'All done'
  if (blocked) ahead = 'Assessment not open yet'
  else if (remaining) ahead = `Next: ${remaining[0].toLowerCase()}`
  const matches = matchesOf(recommendations.data?.items[0])
  const best = matches[0]
  const savedList = (saved.data?.items ?? []).filter((item) => item.faculty)
  const savedTotal = saved.data?.pagination.total

  return (
    <>
      <Greeting name={profile?.firstName}>{next.text}</Greeting>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-12">
        <HeroCard
          className="xl:col-span-4"
          label="Best match score"
          value={best ? `${best.matchPercentage}%` : 'No match yet'}
          note={best ? best.faculty.name : blocked ? 'Scores need the assessment, which is not open yet.' : 'Your scores appear after an assessment.'}
          primary={{ to: next.to, label: next.action }}
          secondary={{ to: '/guidance', label: 'AI guidance' }}
          tilesTitle="Saved faculties"
          tilesNote={savedTotal ? `${savedTotal} in total` : ''}
          emptyTiles="Faculties you save appear here."
          tiles={savedList.slice(0, 3).map((item) => {
            const score = matches.find((entry) => entry.faculty._id === item.faculty._id)?.matchPercentage
            return {
              key: item._id,
              title: item.faculty.name,
              value: score === undefined ? 'Saved' : `${score}%`,
              caption: item.faculty.department?.university?.name || '',
              to: `/faculties/${item.faculty._id}`,
            }
          })}
        />

        <Widget className="xl:col-span-4">
          <div className="grid flex-1 grid-cols-2 gap-3">
            <StatTile
              accent
              label="Assessments"
              icon="checklist"
              to="/assessment"
              value={assessments.data?.pagination.total}
              records={assessments.data?.items}
              note="Could not be loaded"
            />
            <StatTile
              label="Recommendations"
              icon="spark"
              to="/recommendations"
              value={recommendations.data?.pagination.total}
              records={recommendations.data?.items}
              note="Could not be loaded"
            />
            <StatTile label="Saved faculties" icon="bookmark" to="/saved-faculties" value={savedTotal} records={saved.data?.items} note="Could not be loaded" />
            <StatTile
              label="AI chats"
              icon="chat"
              to="/chat"
              value={conversations.data?.length}
              records={conversations.data}
              note="Could not be loaded"
            />
          </div>
        </Widget>

        <ActivityChart
          className="lg:col-span-2 xl:col-span-4"
          title="Your activity"
          hint="Assessments and recommendations over time"
          heading="Your assessments and recommendations over time"
          series={[
            { name: 'Assessments', records: assessments.data?.items },
            { name: 'Recommendations', records: recommendations.data?.items },
          ]}
        />

        <div className="grid content-start gap-4 lg:col-span-2 lg:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
          <ProgressCard
            title="Your path"
            done={done}
            total={steps.length}
            leftText={`${done} of ${steps.length} steps done`}
            rightText={ahead}
          />
          <AccountCard profile={profile} />
        </div>

        <ActivityTable
          className="lg:col-span-2 xl:col-span-8"
          title="Recent activities"
          rows={activityRows(sections)}
          types={['Assessments', 'Recommendations', 'Saved faculties', 'AI chats']}
          emptyText="What you do in HAGE is listed here."
        />
      </div>
    </>
  )
}
