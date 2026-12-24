import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { notify } from '../../redux/shared/notificationSlice.js'
import { saveProgress, submitAssessment } from '../../redux/user/assessmentSlice.js'
import { humanize, idOf } from '../../utils/format.js'
import Button from '../common/Button.jsx'
import Card from '../common/Card.jsx'
import { Alert } from '../feedback/States.jsx'

const EMPTY = { selectedOptions: [], textAnswer: '' }

const isAnswered = (question, answer = EMPTY) =>
  question.questionType === 'TEXT' ? Boolean(answer.textAnswer.trim()) : answer.selectedOptions.length > 0

function savedAnswers(assessment) {
  return Object.fromEntries(
    (assessment.answers || []).map((answer) => [
      idOf(answer.question),
      { selectedOptions: answer.selectedOptions || [], textAnswer: answer.textAnswer || '' },
    ]),
  )
}

/** The request body: only answered questions, in the shape the backend checks. */
const payload = (questions, answers) =>
  questions
    .filter((question) => isAnswered(question, answers[question._id]))
    .map((question) => {
      const answer = answers[question._id]
      return question.questionType === 'TEXT'
        ? { question: question._id, selectedOptions: [], textAnswer: answer.textAnswer.trim() }
        : { question: question._id, selectedOptions: answer.selectedOptions, textAnswer: '' }
    })

/** One question per step, with the progress kept in view. */
export default function QuestionFlow({ assessment, questions }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { saveStatus, submitStatus, submitError } = useSelector((state) => state.assessment)
  const [answers, setAnswers] = useState(() => savedAnswers(assessment))
  const [index, setIndex] = useState(() => {
    const saved = savedAnswers(assessment)
    const first = questions.findIndex((question) => !isAnswered(question, saved[question._id]))
    return Math.max(0, first)
  })
  const [problem, setProblem] = useState('')

  const question = questions[index]
  const answer = answers[question._id] || EMPTY
  const last = index === questions.length - 1
  const answeredCount = questions.filter((item) => isAnswered(item, answers[item._id])).length
  const submitting = submitStatus === 'loading'

  function update(next) {
    setProblem('')
    setAnswers({ ...answers, [question._id]: { ...answer, ...next } })
  }

  function choose(value) {
    if (question.questionType === 'SINGLE_CHOICE') return update({ selectedOptions: [value] })
    const selected = answer.selectedOptions.includes(value)
      ? answer.selectedOptions.filter((item) => item !== value)
      : [...answer.selectedOptions, value]
    return update({ selectedOptions: selected })
  }

  function goTo(next) {
    setProblem('')
    setIndex(next)
  }

  const missing = () => question.isRequired && !isAnswered(question, answer)

  async function save() {
    const list = payload(questions, answers)
    if (!list.length) return setProblem('Answer at least one question before saving.')
    try {
      await dispatch(saveProgress({ id: assessment._id, answers: list })).unwrap()
      dispatch(notify('Progress saved. You can finish later.'))
      navigate('/assessment')
    } catch (error) {
      if (error?.message) dispatch(notify(error.message, 'error'))
    }
  }

  async function finish() {
    const unanswered = questions.findIndex((item) => item.isRequired && !isAnswered(item, answers[item._id]))
    if (unanswered >= 0) {
      setIndex(unanswered)
      return setProblem('This question is required.')
    }
    const list = payload(questions, answers)
    if (!list.length) return setProblem('Answer at least one question first.')
    try {
      await dispatch(submitAssessment({ id: assessment._id, answers: list })).unwrap()
      window.scrollTo({ top: 0 })
    } catch (error) {
      const first = error?.data?.unansweredQuestions?.[0]?.questionId
      const at = questions.findIndex((item) => item._id === first)
      if (at >= 0) setIndex(at)
    }
  }

  function next(event) {
    event.preventDefault()
    if (missing()) return setProblem('This question is required.')
    if (last) return finish()
    return goTo(index + 1)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4">
        <div className="mb-2 flex justify-between gap-3 text-sm text-muted">
          <span>Question {index + 1} of {questions.length}</span>
          <span>{answeredCount} answered</span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-card"
          role="progressbar"
          aria-label="Questions answered"
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={answeredCount}
        >
          <div className="h-full bg-gradient-to-r from-primary to-accent transition-[width]" style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
        </div>
      </div>

      <form onSubmit={next} noValidate>
        <Card>
          <fieldset key={question._id} disabled={submitting}>
            <legend className="mb-1 font-display text-xl font-semibold">{question.question}</legend>
            <p className="mb-4 text-sm text-muted">
              {humanize(question.category)}
              {question.questionType === 'MULTIPLE_CHOICE' && '. Choose all that apply'}
              {!question.isRequired && '. Optional'}
            </p>
            {question.description && <p className="mb-4 text-sm leading-6 text-muted">{question.description}</p>}

            {question.questionType === 'TEXT' ? (
              <textarea
                className="field-control"
                rows={5}
                maxLength={2000}
                aria-label="Your answer"
                aria-invalid={Boolean(problem)}
                value={answer.textAnswer}
                onChange={(event) => update({ textAnswer: event.target.value })}
              />
            ) : (
              <div className="space-y-2">
                {question.options.map((option) => {
                  const checked = answer.selectedOptions.includes(option.value)
                  return (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-page px-4 py-3 text-sm ${checked ? 'border-primary' : 'border-line hover:border-primary/60'}`}
                    >
                      <input
                        type={question.questionType === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'}
                        name={question._id}
                        className="size-4 accent-[var(--brand-purple)]"
                        checked={checked}
                        onChange={() => choose(option.value)}
                      />
                      {option.label}
                    </label>
                  )
                })}
              </div>
            )}
          </fieldset>
          <Alert tone="error" className="mt-4">{problem || submitError?.message}</Alert>
          {submitting && (
            <Alert className="mt-4">Scoring your answers and writing the analysis. This can take up to a minute.</Alert>
          )}
        </Card>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" disabled={index === 0 || submitting} onClick={() => goTo(index - 1)}>
            Previous
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" loading={saveStatus === 'loading'} disabled={submitting} onClick={save}>
              Save and finish later
            </Button>
            <Button type="submit" loading={submitting}>
              {last ? 'Finish assessment' : 'Next'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
