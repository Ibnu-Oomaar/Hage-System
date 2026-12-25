import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import QuestionFlow from '../../components/assessment/QuestionFlow.jsx'
import Button from '../../components/common/Button.jsx'
import Card, { CardTitle } from '../../components/common/Card.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import RichText from '../../components/common/RichText.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { Alert, EmptyState, ErrorState, UnavailableState } from '../../components/feedback/States.jsx'
import { QUESTION_CATEGORIES } from '../../constants/options.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import {
  fetchAssessment,
  fetchAssessmentAvailability,
  fetchQuestions,
} from '../../redux/user/assessmentSlice.js'
import { generateRecommendation } from '../../redux/user/recommendationSlice.js'
import { formatDateTime, humanize } from '../../utils/format.js'

function Results({ assessment }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const generating = useSelector((state) => state.recommendation.generateStatus) === 'loading'
  const scores = QUESTION_CATEGORIES.map((category) => [category, assessment.categoryScores?.[category] || 0])
  const highest = Math.max(1, ...scores.map(([, value]) => value))

  async function generate() {
    try {
      const recommendation = await dispatch(generateRecommendation(assessment._id)).unwrap()
      navigate(`/recommendations/${recommendation._id}`)
    } catch (error) {
      if (error?.message) dispatch(notify(error.message, 'error'))
    }
  }

  return (
    <>
      <PageHeader
        title="Your assessment results"
        description={`Completed ${formatDateTime(assessment.completedAt)}`}
        actions={
          <Button icon="spark" loading={generating} onClick={generate}>
            Get faculty recommendations
          </Button>
        }
      />
      {generating && <Alert className="mb-4">Matching faculties to your answers. This can take up to a minute.</Alert>}

      <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
        <Card className="h-fit">
          <CardTitle>Scores</CardTitle>
          <dl className="space-y-3">
            {scores.map(([category, value]) => (
              <div key={category}>
                <div className="flex justify-between text-sm">
                  <dt>{humanize(category)}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-page" aria-hidden="true">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(value / highest) * 100}%` }} />
                </div>
              </div>
            ))}
          </dl>
          <p className="mt-4 border-t border-line pt-3 text-sm">
            Total score <strong>{assessment.totalScore}</strong>
          </p>
        </Card>

        <Card>
          <CardTitle>AI analysis</CardTitle>
          {assessment.aiAnalysis ? (
            <>
              <RichText>{assessment.aiAnalysis}</RichText>
              <p className="mt-4 text-xs text-muted">Written by AI from your answers. Treat it as guidance.</p>
            </>
          ) : (
            <p className="text-sm text-muted">No written analysis was produced. Your scores are still saved.</p>
          )}
        </Card>
      </div>

      {assessment.answers?.length > 0 && (
        <Card className="mt-4">
          <details>
            <summary className="font-semibold">Your answers ({assessment.answers.length})</summary>
            <dl className="mt-3 divide-y divide-line">
              {assessment.answers.map((answer, index) => {
                const question = typeof answer.question === 'object' ? answer.question : null
                const chosen = answer.selectedOptions
                  ?.map((value) => question?.options?.find((option) => option.value === value)?.label || value)
                  .join(', ')
                return (
                  <div key={question?._id || index} className="py-3 text-sm">
                    <dt className="font-medium">{question?.question || 'Question no longer available'}</dt>
                    <dd className="mt-1 text-muted">{chosen || answer.textAnswer}</dd>
                  </div>
                )
              })}
            </dl>
          </details>
        </Card>
      )}
    </>
  )
}

export default function AssessmentDetailsPage() {
  useDocumentTitle('Assessment')
  const { assessmentId } = useParams()
  const dispatch = useDispatch()
  const {
    current,
    currentStatus,
    currentError,
    questions,
    questionsStatus,
    questionsError,
    availability,
    availabilityStatus,
    availabilityError,
  } = useSelector(
    (state) => state.assessment,
  )
  const canAnswer = availabilityStatus === 'succeeded' && availability?.isAvailable === true
  const unfinished = current?.status === 'IN_PROGRESS'

  const load = useCallback(() => {
    dispatch(fetchAssessment(assessmentId))
  }, [assessmentId, dispatch])
  useEffect(load, [load])

  useEffect(() => {
    if (unfinished) dispatch(fetchAssessmentAvailability())
  }, [dispatch, unfinished])

  useEffect(() => {
    if (unfinished && canAnswer) dispatch(fetchQuestions())
  }, [canAnswer, dispatch, unfinished])

  if (currentStatus === 'failed') {
    return <ErrorState error={currentError} onRetry={load} actions={<Button to="/assessment">All assessments</Button>} />
  }
  // `current` can still hold the previous assessment for one render.
  if (currentStatus !== 'succeeded' || current?._id !== assessmentId) return <LoadingBlock />
  if (!unfinished) return <Results assessment={current} />

  if (availabilityStatus === 'failed') {
    return (
      <ErrorState
        title="Assessment availability could not be checked"
        error={availabilityError}
        onRetry={() => dispatch(fetchAssessmentAvailability())}
        actions={<Button to="/assessment">All assessments</Button>}
      />
    )
  }
  if (availabilityStatus !== 'succeeded') return <LoadingBlock label="Checking assessment availability…" />
  if (!canAnswer) {
    return (
      <UnavailableState
        title="This assessment cannot be continued yet"
        actions={<Button to="/assessment">All assessments</Button>}
      >
        The assessment is not currently published and open to students. Your saved answers are kept.
      </UnavailableState>
    )
  }
  if (questionsStatus === 'failed') {
    return <ErrorState error={questionsError} onRetry={() => dispatch(fetchQuestions())} />
  }
  if (questionsStatus !== 'succeeded') return <LoadingBlock label="Loading questions…" />
  if (questions.length === 0) {
    return (
      <EmptyState icon="checklist" title="There are no questions yet" actions={<Button to="/assessment">Back</Button>}>
        An administrator has not published any assessment questions.
      </EmptyState>
    )
  }
  return <QuestionFlow key={current._id} assessment={current} questions={questions} />
}
