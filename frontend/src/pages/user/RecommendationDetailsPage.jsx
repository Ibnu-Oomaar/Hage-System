import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FacultyCard } from '../../components/catalog/Cards.jsx'
import FacultyActions from '../../components/catalog/FacultyActions.jsx'
import { StatusBadge } from '../../components/common/Badge.jsx'
import Button from '../../components/common/Button.jsx'
import Card, { CardTitle } from '../../components/common/Card.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import RichText from '../../components/common/RichText.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { ErrorState } from '../../components/feedback/States.jsx'
import { useCareerPaths } from '../../hooks/useCareerPaths.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import {
  fetchRecommendation,
  generateRecommendation,
  selectRecommendationUniversity,
  setRecommendationStatus,
} from '../../redux/user/recommendationSlice.js'
import { formatDateTime } from '../../utils/format.js'

const BASED_ON = [
  ['interests', 'Interests'],
  ['academicStrengths', 'Study strengths'],
  ['personalValues', 'Personal values'],
  ['preferences', 'Learning and working preferences'],
]

export default function RecommendationDetailsPage() {
  useDocumentTitle('Recommendation')
  const { recommendationId } = useParams()
  const [searchParams] = useSearchParams()
  const facultyFilter = searchParams.get('faculty')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { current, currentStatus, currentError } = useSelector((state) => state.recommendation)
  const selectionStatus = useSelector((state) => state.recommendation.selectionStatus)
  const generationStatus = useSelector((state) => state.recommendation.generationStatus)
  const compareCount = useSelector((state) => state.comparison.selected.faculties.length)
  const [saving, setSaving] = useState('')
  const ready = currentStatus === 'succeeded' && current?._id === recommendationId
  const unseen = ready && current.status === 'GENERATED'
  const careers = useCareerPaths(ready ? current.recommendedFaculties.filter((entry) => entry.faculty).map((entry) => entry.faculty._id) : [])

  const load = useCallback(() => {
    dispatch(fetchRecommendation(recommendationId))
  }, [dispatch, recommendationId])
  useEffect(load, [load])

  useEffect(() => {
    if (unseen) dispatch(setRecommendationStatus({ id: recommendationId, status: 'VIEWED' }))
  }, [dispatch, recommendationId, unseen])

  async function mark(status) {
    setSaving(status)
    try {
      await dispatch(setRecommendationStatus({ id: recommendationId, status })).unwrap()
      dispatch(notify(status === 'ACCEPTED' ? 'Marked as useful to you.' : 'Marked as not for you.'))
    } catch (error) {
      dispatch(notify(error.message, 'error'))
    }
    setSaving('')
  }

  async function chooseUniversity(facultyId) {
    setSaving(facultyId)
    try {
      await dispatch(selectRecommendationUniversity({ id: recommendationId, facultyId })).unwrap()
      dispatch(notify('Your university selection has been saved.'))
    } catch (error) {
      dispatch(notify(error.message, 'error'))
    }
    setSaving('')
  }

  async function generateAnother() {
    const assessmentResultId = current.assessmentResult?._id
    if (!assessmentResultId) return
    try {
      const recommendation = await dispatch(generateRecommendation(assessmentResultId)).unwrap()
      navigate(`/recommendations/${recommendation._id}`)
    } catch (error) {
      dispatch(notify(error.message, 'error'))
    }
  }

  if (currentStatus === 'failed') {
    return <ErrorState error={currentError} onRetry={load} actions={<Button to="/recommendations">All recommendations</Button>} />
  }
  if (!ready) return <LoadingBlock />

  const allFaculties = current.recommendedFaculties.filter((entry) => entry.faculty)
  const faculties = facultyFilter
    ? allFaculties.filter((entry) => entry.faculty._id === facultyFilter)
    : allFaculties
  const primary = faculties[0]

  return (
    <>
      <PageHeader
        title="Your recommendation"
        description={`Created ${formatDateTime(current.createdAt)}`}
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={current.status} />
            {current.assessmentResult?._id && (
              <Button variant="secondary" icon="spark" loading={generationStatus === 'loading'} onClick={generateAnother}>
                Generate another set from this attempt
              </Button>
            )}
          </div>
        )}
      />

      {current.assessmentResult && (
        <p className="mb-4 text-sm text-muted">
          Based on {current.assessmentResult.assessment?.title || 'assessment'} attempt {current.assessmentResult._id.slice(-6)},
          {' started '}{formatDateTime(current.assessmentResult.createdAt)}.
          {current.assessmentResult.assessment?.slug && current.assessmentResult.resultSlug && (
            <> <Link className="font-medium text-primary hover:underline" to={`/assessment/${current.assessmentResult.assessment.slug}/${current.assessmentResult.resultSlug}`}>View this assessment result</Link>.</>
          )}
        </p>
      )}

      <Card className="mb-6">
        <CardTitle>Why HAGE suggests these</CardTitle>
        {current.aiExplanation ? (
          <RichText>{current.aiExplanation}</RichText>
        ) : (
          <p className="text-sm text-muted">No written explanation was produced.</p>
        )}
        <dl className="mt-4 space-y-2 border-t border-line pt-4">
          {BASED_ON.filter(([key]) => current.basedOn?.[key]?.length).map(([key, label]) => (
            <div key={key} className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
              <dt className="w-36 shrink-0 text-muted">{label}</dt>
              <dd>{[...new Set(current.basedOn[key])].join(', ')}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted">
          This AI-supported guidance uses all four assessment sections and actual HAGE faculty records. It is not a guaranteed decision; review your options and make the final university choice yourself.
        </p>
      </Card>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">
            {facultyFilter && primary ? `Universities offering ${primary.faculty.name}` : 'Suggested faculties'}
          </h2>
          {facultyFilter && <p className="mt-1 text-sm text-muted">Explore the universities offering this faculty.</p>}
        </div>
        {facultyFilter && (
          <Button to={`/recommendations/${recommendationId}`} size="sm" variant="secondary">View all faculties</Button>
        )}
        {!facultyFilter && compareCount > 1 && (
          <Link to="/compare" className="text-sm font-semibold text-primary hover:underline">
            Compare {compareCount} selected
          </Link>
        )}
      </div>
      {facultyFilter && faculties.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">This faculty is not part of this recommendation set.</p>
          <Button className="mt-3" size="sm" variant="secondary" to={`/recommendations/${recommendationId}`}>View all faculties</Button>
        </Card>
      ) : faculties.length === 0 ? (
        <p className="text-sm text-muted">No suitable faculty is currently available in HAGE’s active Somaliland university records.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {faculties.map((entry) => {
            const universityOffers = entry.offeringFaculties?.filter(
              (faculty) => faculty?.department?.university,
            ) || []
            return (
              <li key={entry.faculty._id} className="flex flex-col gap-2">
                <p className="text-sm font-semibold text-primary">
                  {entry === primary ? 'Best overall faculty recommendation' : 'Other suitable faculty'}
                </p>
                <div className="grid flex-1">
                  <FacultyCard faculty={entry.faculty}>
                    <FacultyActions facultyId={entry.faculty._id} />
                  </FacultyCard>
                </div>
                {entry.reason && <p className="px-1 text-sm leading-6 text-muted">{entry.reason}</p>}
                {careers[entry.faculty._id]?.length > 0 && (
                  <p className="px-1 text-sm leading-6">
                    <span className="text-muted">Career paths: </span>
                    {careers[entry.faculty._id].map((path) => path.title).join(', ')}
                  </p>
                )}
                {universityOffers.length > 0 && (
                  <Card className="mt-3">
                    <CardTitle>Choose a university offering {entry.faculty.name}</CardTitle>
                    <ul className="mt-3 space-y-3">
                      {universityOffers.map((offer) => {
                        const university = offer.department.university
                        const chosen = current.selectedFaculty?._id === offer._id
                        return (
                          <li key={offer._id} className="rounded-xl border border-line p-3">
                            <h3 className="font-semibold">
                              <Link className="hover:text-primary" to={`/universities/${university._id}`}>{university.name}</Link>
                            </h3>
                            <p className="mt-1 text-sm text-muted">
                              {offer.department.name} · {university.location?.city}, {university.location?.country}
                            </p>
                            {university.website && (
                              <a className="mt-2 inline-block text-sm font-semibold text-primary hover:underline" href={university.website} target="_blank" rel="noreferrer">
                                University website
                              </a>
                            )}
                            <Button
                              className="mt-3"
                              variant={chosen ? 'primary' : 'secondary'}
                              icon={chosen ? 'check' : undefined}
                              loading={saving === offer._id && selectionStatus === 'loading'}
                              aria-pressed={chosen}
                              onClick={() => chooseUniversity(offer._id)}
                            >
                              {chosen ? 'Selected university' : 'Choose this university'}
                            </Button>
                          </li>
                        )
                      })}
                    </ul>
                  </Card>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <Card className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm font-medium">Was this recommendation useful to you?</p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={current.status === 'ACCEPTED' ? 'primary' : 'secondary'}
            icon="check"
            aria-pressed={current.status === 'ACCEPTED'}
            loading={saving === 'ACCEPTED'}
            onClick={() => mark('ACCEPTED')}
          >
            Yes, it fits
          </Button>
          <Button
            variant={current.status === 'REJECTED' ? 'primary' : 'secondary'}
            icon="close"
            aria-pressed={current.status === 'REJECTED'}
            loading={saving === 'REJECTED'}
            onClick={() => mark('REJECTED')}
          >
            Not for me
          </Button>
        </div>
      </Card>
    </>
  )
}
