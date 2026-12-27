import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import QuestionFlow from '../../components/assessment/QuestionFlow.jsx'
import Button from '../../components/common/Button.jsx'
import Card, { CardTitle } from '../../components/common/Card.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import RichText from '../../components/common/RichText.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { Alert, EmptyState, ErrorState } from '../../components/feedback/States.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { fetchAssessment, fetchQuestions, reanalyzeAssessment, startAssessment } from '../../redux/user/assessmentSlice.js'
import { generateRecommendation } from '../../redux/user/recommendationSlice.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import { formatDateTime, humanize } from '../../utils/format.js'

const RIASEC_DIMENSIONS = ['REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL']
const SECTION_SCORES = [
  ['ACADEMIC_STRENGTH', 'Academic strengths'],
  ['PERSONAL_VALUES', 'Personal values'],
  ['PREFERENCES', 'Preferences'],
]
const LEGACY_SCORE_FIELDS = [
  ['INTEREST', 'Interest'],
  ['SKILLS', 'Skills'],
  ['ACADEMIC_STRENGTH', 'Academic strength'],
  ['PERSONALITY', 'Personality'],
  ['CAREER_PREFERENCE', 'Career preference'],
]

function Results({ assessment, onStartAnother, onGenerateRecommendations, onReanalyze, generationStatus, reanalysisStatus, reanalysisError }) {
  const recommendation = assessment.recommendation
  const recommendedFaculties = recommendation?.recommendedFaculties || []
  const answersByQuestion = new Map((assessment.answers || []).map((answer) => [
    (answer.question?._id || answer.question)?.toString(),
    answer,
  ]))
  const questionsById = new Map()
  for (const question of assessment.assessmentQuestions || []) questionsById.set(question._id.toString(), question)
  for (const answer of assessment.answers || []) {
    const questionId = (answer.question?._id || answer.question)?.toString()
    if (answer.question && typeof answer.question === 'object' && !questionsById.has(questionId)) {
      questionsById.set(questionId, answer.question)
    }
  }
  const attemptQuestions = [...questionsById.values()]
  const isCurrentAssessment = assessment.assessmentVersion === 'CURRENT'
  const hasDetailedScores = Boolean(assessment.scoreDetails?.REALISTIC)

  return (
    <>
      <PageHeader
        title="Your assessment results"
        description={`Attempt ${assessment._id.slice(-6)} · started ${formatDateTime(assessment.createdAt)} · completed ${formatDateTime(assessment.completedAt)}`}
        actions={(
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon="plus" onClick={onStartAnother}>Start another attempt</Button>
            <Button to="/assessment" variant="secondary">Assessment history</Button>
            <Button icon="spark" loading={generationStatus === 'loading'} onClick={onGenerateRecommendations}>
              Generate another recommendation set
            </Button>
            {reanalysisStatus === 'failed' && (
              <Button variant="secondary" onClick={onReanalyze}>
                Retry score calculation
              </Button>
            )}
            {recommendation && <Button to={`/recommendations/${recommendation._id}`} variant="secondary">View original recommendations</Button>}
          </div>
        )}
      />

      <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
        <Card className="h-fit">
          <CardTitle>Assessment scores</CardTitle>
          {isCurrentAssessment ? (
            <>
              {!hasDetailedScores && (
                <Alert tone={reanalysisStatus === 'failed' ? 'error' : 'info'} className="mb-4">
                  {reanalysisStatus === 'failed'
                    ? reanalysisError?.message || 'Scores could not be recalculated. Try again.'
                    : 'Calculating evidence-based scores from your saved answers…'}
                </Alert>
              )}
              {hasDetailedScores && (
                <>
                  <p className="mb-2 text-xs text-muted">Scores are from 0–100 and use evidence from your answers.</p>
                  <h3 className="mb-2 text-sm font-semibold">RIASEC interests</h3>
                  <dl className="space-y-3">
                    {RIASEC_DIMENSIONS.map((dimension) => {
                      const detail = assessment.scoreDetails[dimension]
                      const value = detail?.score ?? assessment.riasecScores?.[dimension] ?? 50
                      return (
                        <div key={dimension}>
                          <div className="flex justify-between text-sm">
                            <dt>{humanize(dimension)}</dt>
                            <dd className="font-semibold">{value}</dd>
                          </div>
                          <div className="mt-1 h-1.5 rounded-full bg-page" aria-hidden="true">
                            <div className="h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
                          </div>
                          {detail?.explanation && <p className="mt-1 text-xs leading-5 text-muted">{detail.explanation}</p>}
                        </div>
                      )
                    })}
                  </dl>
                  <h3 className="mb-2 mt-5 border-t border-line pt-4 text-sm font-semibold">Other section scores</h3>
                  <dl className="space-y-2 text-sm">
                    {SECTION_SCORES.map(([section, label]) => (
                      <div key={section}>
                        <div className="flex justify-between gap-3">
                          <dt>{label}</dt>
                          <dd className="font-semibold">{assessment.scoreDetails[section]?.score ?? assessment.sectionScores?.[section] ?? 50}</dd>
                        </div>
                        {assessment.scoreDetails[section]?.explanation && (
                          <dd className="mt-1 text-xs leading-5 text-muted">{assessment.scoreDetails[section].explanation}</dd>
                        )}
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </>
          ) : (
            <>
              <p className="mb-3 text-xs leading-5 text-muted">
                This result was completed under HAGE’s previous assessment format and is kept for your history.
              </p>
              <dl className="space-y-2 text-sm">
                {LEGACY_SCORE_FIELDS.map(([key, label]) => (
                  <div key={key} className="flex justify-between gap-3">
                    <dt>{label}</dt>
                    <dd className="font-semibold">{assessment.categoryScores?.[key] || 0}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          <p className="mt-4 border-t border-line pt-3 text-sm">
            Total score <strong>{hasDetailedScores ? assessment.totalScore : 'Being calculated'}</strong>{hasDetailedScores && <span className="text-muted"> / 100</span>}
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
            <p className="text-sm text-muted">No AI analysis is available for this earlier assessment.</p>
          )}
        </Card>
      </div>

      {recommendation && (
        <Card className="mt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Faculty recommendations</CardTitle>
              <p className="mt-1 text-sm text-muted">Recommendations are based on your complete assessment. You choose the university.</p>
            </div>
            <Button to={`/recommendations/${recommendation._id}`} variant="secondary" size="sm">
              Compare universities
            </Button>
          </div>
          {recommendedFaculties.length === 0 ? (
            <p className="text-sm text-muted">{recommendation.aiExplanation}</p>
          ) : (
            <ol className="mt-3 space-y-3">
              {recommendedFaculties.map((entry, index) => (
                <li key={entry.faculty?._id || index} className="rounded-xl border border-line p-4">
                  <h3 className="font-semibold">{entry.faculty?.name || 'Faculty no longer available'}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted">{entry.reason}</p>
                  {entry.faculty?._id && entry.offeringFaculties?.some((offer) => offer?.department?.university) && (
                    <Button
                      className="mt-3"
                      size="sm"
                      variant="secondary"
                      icon="arrow"
                      to={`/recommendations/${recommendation._id}?faculty=${encodeURIComponent(entry.faculty._id)}`}
                    >
                      Explore
                    </Button>
                  )}
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}

      {attemptQuestions.length > 0 && (
        <Card className="mt-4">
          <details>
            <summary className="font-semibold">Questions and answers ({attemptQuestions.length})</summary>
            <dl className="mt-3 divide-y divide-line">
              {attemptQuestions.map((question, index) => {
                const answer = answersByQuestion.get(question._id.toString())
                const chosen = answer?.selectedOptions
                  ?.map((value) => question?.options?.find((option) => option.value === value)?.label || value)
                  .join(', ')
                return (
                  <div key={question?._id || index} className="py-3 text-sm">
                    <dt className="font-medium">{question?.question || 'Question no longer available'}</dt>
                    <dd className="mt-1 text-muted">{chosen || answer?.textAnswer || 'No answer submitted'}</dd>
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
  const { slug, resultSlug } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { current, currentAssessment, currentRouteKey, currentStatus, currentError, questions, questionsStatus, questionsError, startStatus, reanalysisStatus, reanalysisError } = useSelector(
    (state) => state.assessment,
  )
  const generationStatus = useSelector((state) => state.recommendation.generationStatus)
  const unfinished = current?.status === 'IN_PROGRESS'
  const hasAttemptQuestions = Array.isArray(current?.assessmentQuestions)
  const questionsForAttempt = hasAttemptQuestions ? current.assessmentQuestions : questions

  async function startAnother(forceNew = false) {
    try {
      const started = await dispatch(startAssessment({ forceNew })).unwrap()
      if (!started.assessmentResult?._id) throw new Error('HAGE did not return the new assessment attempt. Please refresh and try again.')
      navigate(`/assessment/${encodeURIComponent(started.assessmentResult._id)}`)
    } catch (error) {
      const skippedDuplicate = error?.name === 'ConditionError'
        || error?.message?.startsWith('Aborted due to condition callback')
      if (!skippedDuplicate && error?.message) dispatch(notify(error.message, 'error'))
    }
  }

  async function generateRecommendations() {
    try {
      const recommendation = await dispatch(generateRecommendation(current._id)).unwrap()
      navigate(`/recommendations/${recommendation._id}`)
    } catch (error) {
      if (error?.message) dispatch(notify(error.message, 'error'))
    }
  }

  const load = useCallback(() => {
    dispatch(fetchAssessment({ slug, resultSlug }))
  }, [dispatch, resultSlug, slug])
  useEffect(load, [load])

  useEffect(() => {
    if (
      currentStatus === 'succeeded' &&
      current?.status === 'COMPLETED' &&
      (current.analysisStatus !== 'SUCCEEDED' || !current.scoreDetails?.REALISTIC) &&
      reanalysisStatus === 'idle'
    ) {
      dispatch(reanalyzeAssessment(current._id))
    }
  }, [current, currentStatus, dispatch, reanalysisStatus])

  useEffect(() => {
    if (!current?.assessmentSlug || !current.resultSlug) return
    const canonicalPath = `/assessment/${current.assessmentSlug}/${current.resultSlug}`
    if (slug !== current.assessmentSlug || resultSlug !== current.resultSlug) {
      navigate(canonicalPath, { replace: true })
    }
  }, [current, navigate, resultSlug, slug])

  useEffect(() => {
    if (unfinished && !hasAttemptQuestions) dispatch(fetchQuestions())
  }, [dispatch, hasAttemptQuestions, unfinished])

  if (currentStatus === 'failed') {
    return <ErrorState error={currentError} onRetry={load} actions={<Button to="/assessment">All assessments</Button>} />
  }
  if (currentStatus !== 'succeeded' || currentRouteKey !== `${slug}/${resultSlug || ''}`) return <LoadingBlock />
  if (!current && currentAssessment) {
    return (
      <>
        <PageHeader title={currentAssessment.title} description="Explore your interests, strengths, values, and preferences." />
        <Card>
          <CardTitle>Start your assessment</CardTitle>
          <p className="mb-4 text-sm leading-6 text-muted">
            Your answers will be saved to your assessment history and used to prepare your personalized analysis.
          </p>
          <Button loading={startStatus === 'loading'} onClick={() => startAnother()}>Start assessment</Button>
        </Card>
      </>
    )
  }
  if (!current) return <ErrorState error="Assessment result not found." actions={<Button to="/assessment">All assessments</Button>} />
  if (!unfinished) {
    return (
      <Results
        assessment={current}
        onStartAnother={() => startAnother(true)}
        onGenerateRecommendations={generateRecommendations}
        generationStatus={generationStatus}
        onReanalyze={() => dispatch(reanalyzeAssessment(current._id))}
        reanalysisStatus={reanalysisStatus}
        reanalysisError={reanalysisError}
      />
    )
  }

  if (!hasAttemptQuestions && questionsStatus === 'failed') {
    return <ErrorState error={questionsError} onRetry={() => dispatch(fetchQuestions())} />
  }
  if (!hasAttemptQuestions && questionsStatus !== 'succeeded') return <LoadingBlock label="Loading questions…" />
  if (questionsForAttempt.length === 0) {
    return (
      <EmptyState icon="checklist" title="There are no questions yet" actions={<Button to="/assessment">Back</Button>}>
        An administrator has not published any assessment questions.
      </EmptyState>
    )
  }
  return <QuestionFlow key={current._id} assessment={current} questions={questionsForAttempt} />
}
