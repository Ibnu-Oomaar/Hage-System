  
import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'

import Icon from '../../components/common/Icon.jsx'
import VerifiedTick from '../../components/common/VerifiedTick.jsx'
import ActivityChart from '../../components/dashboard/ActivityChart.jsx'
import ActivityTable from '../../components/dashboard/ActivityTable.jsx'

import {
  Greeting,
  HeroCard,
  ProgressCard,
  StatTile,
  Widget,
} from '../../components/dashboard/Widgets.jsx'

import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { ErrorState } from '../../components/feedback/States.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

import { loadDashboard } from '../../redux/user/userDashboardSlice.js'
import { selectUserProfile } from '../../redux/user/userSelectors.js'

import { formatDate, plural } from '../../utils/format.js'
import { nameOf } from '../../utils/person.js'
import { referenceOf } from '../../utils/reference.js'


/* --------------------------------------------------
   Dashboard data helpers
-------------------------------------------------- */

const getItems = (section) => section?.data?.items ?? []

const getTotal = (section) =>
  section?.data?.pagination?.total ?? getItems(section).length

const assessmentPath = (item) => item?.assessmentSlug
  ? `/assessment/${item.assessmentSlug}${item.resultSlug ? `/${item.resultSlug}` : ''}`
  : '/assessment'


/* --------------------------------------------------
   Determine the student's next step
-------------------------------------------------- */

function nextStep({
  assessments,
  recommendations,
  saved,
}) {
  const assessmentItems = getItems(assessments)
  const recommendationItems = getItems(recommendations)
  const savedItems = getItems(saved)

  const unfinished = assessmentItems.find(
    (item) => item.status === 'IN_PROGRESS'
  )

  if (unfinished) {
    return {
      text: 'You started an assessment and have not completed it.',
      to: assessmentPath(unfinished),
      action: 'Continue assessment',
    }
  }

  if (recommendationItems.length === 0) {
    const completed = assessmentItems.find(
      (item) => item.status === 'COMPLETED'
    )

    if (completed) {
      return {
        text: 'Your assessment is complete. Check your analysis and faculty recommendations.',
        to: assessmentPath(completed),
        action: 'Open your results',
      }
    }

    return {
      text: 'Complete your assessment to receive personalized faculty recommendations.',
      to: '/assessment',
      action: 'Start assessment',
    }
  }

  const unselected = recommendationItems.find(
    (item) => !item.selectedUniversity
  )

  if (unselected) {
    return {
      text: 'Explore and compare Somaliland universities offering your recommended faculty.',
      to: `/recommendations/${unselected._id}`,
      action: 'Choose a university',
    }
  }

  if (savedItems.length === 0) {
    return {
      text: 'Save the faculties that interest you so you can compare them later.',
      to: '/recommendations',
      action: 'See recommendations',
    }
  }

  return {
    text: 'Compare your saved faculties before making your final decision.',
    to: '/compare',
    action: 'Compare faculties',
  }
}


/* --------------------------------------------------
   Student progress steps
-------------------------------------------------- */

function pathSteps({
  assessments,
  recommendations,
  saved,
}) {
  const assessmentItems = getItems(assessments)
  const recommendationItems = getItems(recommendations)
  const savedTotal = getTotal(saved)

  return [
    [
      'Complete an assessment',
      assessmentItems.some(
        (item) => item.status === 'COMPLETED'
      ),
    ],
    [
      'Get faculty recommendations',
      recommendationItems.length > 0,
    ],
    [
      'Choose a university',
      recommendationItems.some(
        (item) => Boolean(item.selectedUniversity)
      ),
    ],
    [
      'Save a faculty',
      savedTotal >= 1,
    ],
    [
      'Save a second faculty to compare',
      savedTotal >= 2,
    ],
  ]
}


/* --------------------------------------------------
   Faculty recommendation helper
-------------------------------------------------- */

const matchesOf = (recommendation) =>
  (recommendation?.recommendedFaculties ?? []).filter(
    (entry) => entry?.faculty
  )


/* --------------------------------------------------
   Recent activity data
-------------------------------------------------- */

function activityRows({
  assessments,
  recommendations,
  saved,
  conversations,
}) {
  return [
    ...getItems(assessments).map((item) => ({
      key: item._id,
      reference: referenceOf('ASM', item._id),
      icon: 'checklist',
      name: 'Assessment',
      type: 'Assessments',
      detail: plural(item.answers?.length ?? 0, 'answer'),
      status: item.status,
      date: item.createdAt,
      to: assessmentPath(item),
    })),

    ...getItems(recommendations).map((item) => {
      const top = matchesOf(item)[0]

      return {
        key: item._id,
        reference: referenceOf('REC', item._id),
        icon: 'spark',
        name: top?.faculty?.name ?? 'Faculty recommendations',
        type: 'Recommendations',
        detail: item.selectedUniversity?.name ?? '',
        status: item.status,
        date: item.createdAt,
        to: `/recommendations/${item._id}`,
      }
    }),

    ...getItems(saved)
      .filter((item) => item.faculty)
      .map((item) => ({
        key: item._id,
        reference: referenceOf('SAV', item._id),
        icon: 'bookmark',
        name: item.faculty.name,
        type: 'Saved faculties',
        detail:
          item.faculty.department?.university?.name ?? '',
        status: 'SAVED',
        date: item.createdAt,
        to: `/faculties/${item.faculty._id}`,
      })),

    ...(conversations?.data ?? []).map((item) => ({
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


/* --------------------------------------------------
   Account card
-------------------------------------------------- */

function AccountCard({ profile }) {
  return (
    <Widget
      title="My account"
      action={
        <Link
          to="/profile"
          className="rounded-full bg-shell px-4 py-2 text-xs font-medium hover:text-primary"
        >
          View profile
        </Link>
      }
    >
      <div className="grid grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-2">

        {/* Student account information */}

        <div className="ink-card min-w-0 rounded-2xl p-4">
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#10182f]">
            {profile?.status === 'ACTIVE' ? 'Active' : 'Account'}
          </span>

          <p className="mt-6 flex items-center gap-1.5 font-semibold">
            <span className="truncate">
              {nameOf(profile)}
            </span>

            <VerifiedTick show={profile?.isEmailVerified} />
          </p>

          <p className="truncate text-xs text-white/70">
            {profile?.email}
          </p>

          <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs">

            <div>
              <dt className="text-white/60">
                Member since
              </dt>

              <dd>
                {formatDate(profile?.createdAt)}
              </dd>
            </div>

            <div>
              <dt className="text-white/60">
                Signs in with
              </dt>

              <dd>
                {profile?.authProvider === 'GOOGLE'
                  ? 'Google'
                  : 'Email'}
              </dd>
            </div>

          </dl>
        </div>

        {/* Career advisor navigation */}

        <Link
          to="/career-advisors"
          className="accent-card flex min-w-0 flex-col justify-between gap-6 rounded-2xl p-4"
        >
          <Icon name="users" />

          <span>
            <span className="block text-sm font-semibold">
              Career advisors
            </span>

            <span className="block text-xs text-white/85">
              Explore career advisors
            </span>
          </span>
        </Link>

      </div>
    </Widget>
  )
}


/* --------------------------------------------------
   Student dashboard page
-------------------------------------------------- */

export default function DashboardPage() {
  useDocumentTitle('Dashboard')

  const dispatch = useDispatch()

  const profile = useSelector(selectUserProfile)

  const { status, sections } = useSelector(
    (state) => state.userDashboard
  )

  /* Load dashboard data */

  const load = useCallback(
    () => dispatch(loadDashboard()),
    [dispatch]
  )

  useEffect(() => {
    load()
  }, [load])


  /* Loading and error states */

  if (status === 'failed' && !sections) {
    return <ErrorState onRetry={load} />
  }

  if (!sections) {
    return (
      <LoadingBlock label="Loading your dashboard…" />
    )
  }


  /* Dashboard sections */

  const {
    assessments,
    recommendations,
    saved,
    conversations,
  } = sections


  /* Calculate dashboard progress */

  const next = nextStep(sections)

  const steps = pathSteps(sections)

  const done = steps.filter(
    ([, complete]) => complete
  ).length

  const remaining = steps.find(
    ([, complete]) => !complete
  )

  const ahead = remaining
    ? `Next: ${remaining[0].toLowerCase()}`
    : 'All done'


  /* Recommended faculties */

  const matches = matchesOf(
    getItems(recommendations)[0]
  )

  const best = matches[0]

  /* Saved faculties */

  const savedList = getItems(saved).filter(
    (item) => item.faculty
  )

  const savedTotal = getTotal(saved)


  /* Activity records */

  const rows = activityRows(sections)


  /* Dashboard UI */

  return (
    <>
      <Greeting name={profile?.firstName}>
        {next.text}
      </Greeting>

      <div className="stagger grid gap-4 lg:grid-cols-2 xl:grid-cols-12">

        {/* Recommended faculty and saved faculties */}

        <HeroCard
          className="xl:col-span-4"
          label="Recommended faculty"
          value={
            best?.faculty?.name ??
            'Not yet recommended'
          }
          note={
            best
              ? 'Based on your assessment results'
              : 'Your recommendation follows assessment completion.'
          }
          primary={{
            to: next.to,
            label: next.action,
          }}
          secondary={{
            to: '/guidance',
            label: 'AI guidance',
          }}
          tilesTitle="Saved faculties"
          tilesNote={
            savedTotal ? `${savedTotal} in total` : ''
          }
          emptyTiles="Faculties you save appear here."
          tiles={savedList.slice(0, 3).map((item) => ({
            key: item._id,
            title: item.faculty.name,
            value: 'Saved',
            caption:
              item.faculty.department?.university?.name ?? '',
            to: `/faculties/${item.faculty._id}`,
          }))}
        />


        {/* Dashboard statistics */}

        <Widget className="xl:col-span-4">
          <div className="grid flex-1 grid-cols-2 gap-3">

            <StatTile
              accent
              label="Assessments"
              icon="checklist"
              to="/assessment"
              value={getTotal(assessments)}
              records={getItems(assessments)}
              note="Could not be loaded"
            />

            <StatTile
              label="Recommendations"
              icon="spark"
              to="/recommendations"
              value={getTotal(recommendations)}
              records={getItems(recommendations)}
              note="Could not be loaded"
            />

            <StatTile
              label="Saved faculties"
              icon="bookmark"
              to="/saved-faculties"
              value={savedTotal}
              records={getItems(saved)}
              note="Could not be loaded"
            />

            <StatTile
              label="AI chats"
              icon="chat"
              to="/chat"
              value={conversations?.data?.length ?? 0}
              records={conversations?.data ?? []}
              note="Could not be loaded"
            />

          </div>
        </Widget>


        {/* Student activity chart */}

        <ActivityChart
          className="lg:col-span-2 xl:col-span-4"
          title="Your activity"
          hint="Assessments and recommendations over time"
          heading="Your assessments and recommendations over time"
          series={[
            {
              name: 'Assessments',
              records: getItems(assessments),
            },
            {
              name: 'Recommendations',
              records: getItems(recommendations),
            },
          ]}
        />


        {/* Progress and account */}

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


        {/* Recent activities */}

        <ActivityTable
          className="lg:col-span-2 xl:col-span-8"
          title="Recent activities"
          rows={rows}
          types={[
            'Assessments',
            'Recommendations',
            'Saved faculties',
            'AI chats',
          ]}
          emptyText="What you do in HAGE is listed here."
        />

      </div>
    </>
  )
}
