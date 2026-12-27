import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { notify } from '../../redux/shared/notificationSlice.js'
import { saveProgress, submitAssessment } from '../../redux/user/assessmentSlice.js'
import { humanize, idOf } from '../../utils/format.js'
import Button from '../common/Button.jsx'
import Card from '../common/Card.jsx'
import Icon from '../common/Icon.jsx'
import { Alert } from '../feedback/States.jsx'

const EMPTY = { selectedOptions: [], textAnswer: '' }
const TEXT_LIMIT = 2000
const RIASEC_DIMENSIONS = ['REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL']
const SECTIONS = [
  { category: 'RIASEC', title: 'Interest Assessment (RIASEC)' },
  { category: 'ACADEMIC_STRENGTH', title: 'Academic Strengths Assessment' },
  { category: 'PERSONAL_VALUES', title: 'Personal Values Assessment' },
  { category: 'PREFERENCES', title: 'Preferences Assessment' },
]

const isAnswered = (question, answer = EMPTY) =>
  question.questionType === 'TEXT' ? Boolean(answer?.textAnswer?.trim()) : Boolean(answer?.selectedOptions?.length)

function savedAnswers(assessment) {
  return Object.fromEntries(
    (assessment.answers || []).map((answer) => [
      idOf(answer.question),
      { selectedOptions: answer.selectedOptions || [], textAnswer: answer.textAnswer || '' },
    ]),
  )
}

function initialQuestionIndex(assessment, questions) {
  const orderedQuestions = SECTIONS.flatMap(({ category }) =>
    questions
      .filter((question) => question.category === category)
      .sort((a, b) => a.order - b.order),
  )
  const restoredAnswers = savedAnswers(assessment)

  if (Object.keys(restoredAnswers).length === 0 || orderedQuestions.length === 0) return -1

  const firstUnanswered = orderedQuestions.findIndex(
    (question) => !isAnswered(question, restoredAnswers[question._id]),
  )
  return firstUnanswered >= 0 ? firstUnanswered : orderedQuestions.length - 1
}

const payload = (questions, answers) =>
  questions
    .filter((question) => isAnswered(question, answers[question._id]))
    .map((question) => {
      const answer = answers[question._id]
      return question.questionType === 'TEXT'
        ? { question: question._id, selectedOptions: [], textAnswer: answer.textAnswer.trim() }
        : { question: question._id, selectedOptions: answer.selectedOptions, textAnswer: '' }
    })

export default function QuestionFlow({ assessment, questions }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { saveStatus, submitStatus, submitError } = useSelector((state) => state.assessment)
  const [answers, setAnswers] = useState(() => savedAnswers(assessment))
  const [index, setIndex] = useState(() => initialQuestionIndex(assessment, questions))
  const [problem, setProblem] = useState('')

  const orderedQuestions = SECTIONS.flatMap(({ category }) =>
    questions
      .filter((question) => question.category === category)
      .sort((a, b) => a.order - b.order),
  )
  const question = orderedQuestions[index]
  const answer = question ? answers[question._id] || EMPTY : EMPTY
  const section = question ? SECTIONS.find((item) => item.category === question.category) : null
  const last = index === orderedQuestions.length - 1
  const lastInSection = last || orderedQuestions[index + 1]?.category !== question?.category
  const answeredCount = orderedQuestions.filter((item) => isAnswered(item, answers[item._id])).length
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

  async function save() {
    const list = payload(orderedQuestions, answers)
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
    const requiredQuestion = orderedQuestions.find(
      (item) => item.isRequired && !isAnswered(item, answers[item._id]),
    )
    if (requiredQuestion) {
      setIndex(orderedQuestions.indexOf(requiredQuestion))
      return setProblem('This question is required.')
    }

    const missingSection = SECTIONS.find(({ category }) =>
      !orderedQuestions.some((item) => item.category === category && isAnswered(item, answers[item._id])),
    )
    if (missingSection) {
      const first = orderedQuestions.findIndex((item) => item.category === missingSection.category)
      setIndex(first)
      return setProblem(`Answer at least one question in ${missingSection.title}.`)
    }

    const answeredRiasecTextQuestion = orderedQuestions.some((item) =>
      item.category === 'RIASEC' &&
      item.questionType === 'TEXT' &&
      isAnswered(item, answers[item._id]),
    )
    const missingDimension = answeredRiasecTextQuestion
      ? null
      : RIASEC_DIMENSIONS.find((dimension) =>
        !orderedQuestions.some((item) =>
          item.category === 'RIASEC' &&
          item.riasecDimension === dimension &&
          isAnswered(item, answers[item._id]),
        ),
      )
    if (missingDimension) {
      const first = orderedQuestions.findIndex(
        (item) => item.category === 'RIASEC' && item.riasecDimension === missingDimension,
      )
      setIndex(first)
      return setProblem(`Answer the ${humanize(missingDimension)} interest question.`)
    }

    const list = payload(orderedQuestions, answers)
    if (!list.length) return setProblem('Answer the assessment questions first.')
    try {
      await dispatch(submitAssessment({ id: assessment._id, answers: list })).unwrap()
      window.scrollTo({ top: 0 })
    } catch (error) {
      const first = error?.data?.unansweredQuestions?.[0]?.questionId
      const at = orderedQuestions.findIndex((item) => item._id === first)
      if (at >= 0) setIndex(at)
    }
  }

  function next(event) {
    event.preventDefault()
    if (question.isRequired && !isAnswered(question, answer)) {
      return setProblem('This question is required.')
    }
    if (last) return finish()
    setProblem('')
    setIndex(index + 1)
  }

  if (!question) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="sm:p-7">
          <p className="chip mb-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold">Student Assessment</p>
          <h2 className="font-display text-2xl font-semibold">Assessment Introduction</h2>
          <p className="mt-3 leading-7 text-muted">
            This assessment helps you reflect on vocational interests, academic strengths, personal values, and preferred learning and working environments. HAGE uses your complete answers to provide personalized faculty guidance.
          </p>
          <h3 className="mt-5 font-semibold">How to answer</h3>
          <p className="mt-2 leading-7 text-muted">
            Answer honestly, select the options that fit you best, and write clearly where a written response is offered. Complete each of the four question sections, including all six RIASEC interest dimensions. You can save your progress and return later.
          </p>
          <Alert className="mt-5">
            Recommendations are AI-supported guidance based on your answers and HAGE database records. They are not guaranteed decisions; you make the final university choice.
          </Alert>
        </Card>
        <div className="mt-4 flex justify-end">
          <Button icon="arrowRight" onClick={() => setIndex(0)}>Begin assessment</Button>
        </div>
      </div>
    )
  }

  const choice = question.questionType !== 'TEXT'

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4">
        <div className="mb-2 flex justify-between gap-3 text-sm text-muted">
          <span className="font-semibold text-ink">{section.title}</span>
          <span>Question {index + 1} of {orderedQuestions.length} · {answeredCount} answered</span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-label="Questions answered"
          aria-valuemin={0}
          aria-valuemax={orderedQuestions.length}
          aria-valuenow={answeredCount}
        >
          <div
            className="h-full rounded-full bg-linear-to-r from-primary to-accent transition-[width] duration-500"
            style={{ width: `${(answeredCount / orderedQuestions.length) * 100}%` }}
          />
        </div>
      </div>

      <form onSubmit={next} noValidate>
        <Card className="sm:p-7">
          <fieldset key={question._id} disabled={submitting} className="rise min-w-0">
            <legend className="mb-3 w-full font-display text-xl font-semibold leading-snug sm:text-2xl">
              {question.question}
            </legend>
            <ul className="mb-4 flex flex-wrap gap-1.5 text-xs font-semibold">
              {question.riasecDimension && (
                <li className="chip rounded-full px-2.5 py-1">{humanize(question.riasecDimension)}</li>
              )}
              <li className="rounded-full border border-line px-2.5 py-1 text-muted">
                {question.isRequired ? 'Required' : 'Optional'}
              </li>
              {choice && (
                <li className="rounded-full border border-line px-2.5 py-1 text-muted">
                  {question.questionType === 'MULTIPLE_CHOICE' ? 'Choose all that apply' : 'Choose one'}
                </li>
              )}
            </ul>
            {question.description && <p className="mb-4 text-sm leading-6 text-muted">{question.description}</p>}

            {!choice ? (
              <div>
                <textarea
                  className="field-control resize-y leading-6"
                  rows={6}
                  maxLength={TEXT_LIMIT}
                  placeholder="Write in your own words"
                  aria-label="Your answer"
                  aria-invalid={Boolean(problem)}
                  value={answer.textAnswer}
                  onChange={(event) => update({ textAnswer: event.target.value })}
                />
                <p className="mt-1.5 text-right text-xs tabular-nums text-muted">
                  {answer.textAnswer.length}/{TEXT_LIMIT}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {question.options.map((option, position) => {
                  const checked = answer.selectedOptions.includes(option.value)
                  return (
                    <label
                      key={option.value}
                      className={`relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-raised px-4 py-3.5 text-sm transition has-focus-visible:ring-4 has-focus-visible:ring-primary/25 ${checked ? 'border-primary' : 'border-line hover:border-primary/50'}`}
                    >
                      <input
                        type={question.questionType === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'}
                        name={question._id}
                        className="absolute inset-0 size-full cursor-pointer appearance-none rounded-2xl opacity-0"
                        checked={checked}
                        onChange={() => choose(option.value)}
                      />
                      <span
                        aria-hidden="true"
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition ${checked ? 'bg-primary text-on-primary' : 'bg-card text-muted'}`}
                      >
                        {checked ? <Icon name="check" size={16} /> : String.fromCharCode(65 + position)}
                      </span>
                      <span className="min-w-0 font-medium">{option.label}</span>
                    </label>
                  )
                })}
              </div>
            )}
          </fieldset>
          <Alert tone="error" className="mt-4">{problem || submitError?.message}</Alert>
          {submitting && (
            <Alert className="mt-4">Scoring all sections and analyzing your answers. This can take up to a minute.</Alert>
          )}
        </Card>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" disabled={submitting} onClick={() => setIndex(index === 0 ? -1 : index - 1)}>
            Previous
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" loading={saveStatus === 'loading'} disabled={submitting} onClick={save}>
              Save and finish later
            </Button>
            <Button type="submit" loading={submitting}>
              {last ? 'Submit assessment' : lastInSection ? 'Next section' : 'Next question'}
            </Button>
          </div>
        </div>
      </form>

      {orderedQuestions.length > 1 && (
        <nav aria-label="Jump to a question" className="mt-6 border-t border-line pt-4">
          <ul className="flex flex-wrap justify-center gap-1.5">
            {orderedQuestions.map((item, position) => {
              const done = isAnswered(item, answers[item._id])
              return (
                <li key={item._id}>
                  <button
                    type="button"
                    className={`size-9 rounded-lg border text-xs font-semibold tabular-nums transition ${done ? 'chip border-transparent' : 'border-line text-muted hover:border-primary'} ${position === index ? 'ring-2 ring-primary' : ''}`}
                    aria-current={position === index ? 'step' : undefined}
                    aria-label={`Go to question ${position + 1}, ${done ? 'answered' : 'not answered'}`}
                    disabled={submitting}
                    onClick={() => {
                      setProblem('')
                      setIndex(position)
                    }}
                  >
                    {position + 1}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </div>
  )
}
