import { useCallback, useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import Button from '../../components/common/Button.jsx'
import Card, { CardTitle } from '../../components/common/Card.jsx'
import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { QuestionPreview } from '../../components/admin/previews.jsx'
import { StatusBadge } from '../../components/common/Badge.jsx'
import { Alert } from '../../components/feedback/States.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { TextField } from '../../components/forms/Fields.jsx'
import { QUESTION_CATEGORIES, QUESTION_TYPES, RIASEC_DIMENSIONS } from '../../constants/options.js'
import { assessmentQuestionApi } from '../../services/api/admin/assessmentQuestionApi.js'
import { adminQuestions } from '../../redux/admin/assessmentQuestionSlice.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import { formatDateTime, humanize, truncate } from '../../utils/format.js'

const isChoice = (values) => values.questionType !== 'TEXT'

const FIELDS = [
  { name: 'question', label: 'Question', type: 'textarea', required: true, maxLength: 1000, rows: 3, section: 'The question', hint: 'Each question must be worded differently.' },
  { name: 'description', label: 'Help text', type: 'textarea', maxLength: 500, rows: 2, section: 'The question', hint: 'A short line shown under the question.' },
  {
    name: 'category',
    label: 'Category',
    type: 'select',
    required: true,
    half: true,
    section: 'How it is answered',
    options: QUESTION_CATEGORIES.map((value) => ({ value, label: humanize(value) })),
    placeholder: 'Choose a category',
  },
  {
    name: 'riasecDimension',
    label: 'RIASEC dimension',
    type: 'select',
    required: true,
    half: true,
    section: 'How it is answered',
    options: RIASEC_DIMENSIONS,
    placeholder: 'Choose a dimension',
    when: (values) => values.category === 'RIASEC',
  },
  {
    name: 'questionType',
    label: 'Answer type',
    type: 'select',
    required: true,
    half: true,
    section: 'How it is answered',
    default: 'SINGLE_CHOICE',
    options: QUESTION_TYPES.map((value) => ({ value, label: humanize(value) })),
  },
  { name: 'options', label: 'Options', type: 'options', section: 'How it is answered', when: isChoice },
  { name: 'order', label: 'Position in the assessment', type: 'number', required: true, min: 1, half: true, icon: 'hash', section: 'Placement' },
  { name: 'isRequired', label: 'Students must answer this', type: 'checkbox', default: true, section: 'Placement' },
]

const details = (item) => [
  ['Question', item.question],
  ['Help text', item.description],
  ['Status', <StatusBadge key="status" status={item.status} />],
  ['Category', humanize(item.category)],
  ['RIASEC dimension', item.riasecDimension && humanize(item.riasecDimension)],
  ['Answer type', humanize(item.questionType)],
  ['Options', item.options?.length ? item.options.map((option) => `${option.label} (${option.score})`).join('\n') : ''],
  ['Required', item.isRequired ? 'Yes' : 'No'],
  ['Position', item.order],
  ['Added', formatDateTime(item.createdAt)],
]

const COLUMNS = [
  { header: 'Order', cell: (item) => item.order },
  { header: 'Question', cell: (item) => <span className="font-medium">{truncate(item.question, 110)}</span> },
  { header: 'Category', cell: (item) => humanize(item.category) },
  { header: 'Type', cell: (item) => humanize(item.questionType) },
  { header: 'Status', cell: (item) => <StatusBadge status={item.status} /> },
]

// The backend's delete only marks a question inactive, so one button covers both.
const actions = (item) => [
  item.status === 'ACTIVE'
    ? {
        action: 'deactivate',
        label: 'Deactivate',
        destructive: true,
        message: 'Students will no longer be asked this question. Earlier answers are kept.',
        done: 'Deactivated the question.',
      }
    : {
        action: 'activate',
        label: 'Activate',
        message: 'Students will be asked this question again.',
        done: 'Activated the question.',
      },
]

const nameOf = (item) => truncate(item.question, 80)

/* A text question carries no options. */
const transform = (body) => (body.questionType === 'TEXT' ? { ...body, options: [] } : body)

function AssessmentAvailability() {
  const dispatch = useDispatch()
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')

  const load = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setLoading(true)
      setError('')
    }
    try {
      const next = await assessmentQuestionApi.getSettings()
      setSettings(next)
      setTitle(next.assessment.title)
    } catch (requestError) {
      setError(requestError?.message || 'Assessment settings could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let current = true
    assessmentQuestionApi.getSettings()
      .then((next) => {
        if (current) {
          setSettings(next)
          setTitle(next.assessment.title)
        }
      })
      .catch((requestError) => {
        if (current) setError(requestError?.message || 'Assessment settings could not be loaded.')
      })
      .finally(() => {
        if (current) setLoading(false)
      })
    return () => {
      current = false
    }
  }, [])

  async function update(statuses) {
    setSaving(true)
    setError('')
    try {
      const next = await assessmentQuestionApi.updateSettings(statuses)
      setSettings(next)
      setTitle(next.assessment.title)
      dispatch(notify(statuses.title !== undefined
        ? `Assessment name saved. Student URL: /assessment/${next.assessment.slug}`
        : next.assessment.publicationStatus === 'PUBLISHED' && next.assessment.accessStatus === 'OPEN'
          ? 'Assessment is published and open to students.'
          : 'Student access is closed.'))
    } catch (requestError) {
      setError(requestError?.message || 'Assessment settings could not be updated.')
    } finally {
      setSaving(false)
    }
  }

  if (loading && !settings) {
    return <Card className="mb-4"><LoadingBlock label="Loading assessment availability…" /></Card>
  }

  if (!settings) {
    return (
      <Card className="mb-4">
        <CardTitle>Student availability</CardTitle>
        <Alert tone="error">{error || 'Assessment settings could not be loaded.'}</Alert>
        <Button className="mt-3" variant="secondary" icon="refresh" onClick={() => load(true)}>Retry</Button>
      </Card>
    )
  }

  const { assessment, activeQuestionCount, isConfigured, missingSections, missingDimensions } = settings
  const publishedAndOpen = assessment.publicationStatus === 'PUBLISHED' && assessment.accessStatus === 'OPEN'
  const available = publishedAndOpen && isConfigured

  return (
    <Card className="mb-4">
      <CardTitle
        action={(
          <Button variant="secondary" size="sm" icon="refresh" loading={loading} onClick={() => load(true)}>
            Refresh status
          </Button>
        )}
      >
        Student availability
      </CardTitle>
      <p className="mb-3 text-sm text-muted">
        Publication: <strong className="text-ink">{humanize(assessment.publicationStatus)}</strong>
        {' · '}Student access: <strong className="text-ink">{humanize(assessment.accessStatus)}</strong>
        {' · '}{activeQuestionCount} active questions
      </p>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1">
          <TextField
            label="Assessment name"
            value={title}
            maxLength={150}
            required
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <Button
          variant="secondary"
          loading={saving}
          disabled={!title.trim() || title.trim() === assessment.title}
          onClick={() => update({ title: title.trim() })}
        >
          Save name
        </Button>
      </div>
      <Alert tone={available ? 'success' : isConfigured ? 'warning' : 'error'}>
        {available
          ? 'Students can start the assessment.'
          : isConfigured
            ? 'The questions are configured. Publish and open the assessment to let students start.'
            : (
              <>
                Configure all required sections before publishing.{' '}
                {missingSections.length > 0 && `Missing sections: ${missingSections.map(humanize).join(', ')}. `}
                {missingDimensions.length > 0 && `Missing RIASEC dimensions: ${missingDimensions.map(humanize).join(', ')}.`}
              </>
            )}
      </Alert>
      {error && <Alert tone="error" className="mt-3">{error}</Alert>}
      <div className="mt-4 flex justify-end">
        {publishedAndOpen ? (
          <Button variant="secondary" loading={saving} onClick={() => update({ accessStatus: 'CLOSED' })}>
            Close student access
          </Button>
        ) : (
          <Button
            loading={saving}
            disabled={!isConfigured}
            onClick={() => update({ publicationStatus: 'PUBLISHED', accessStatus: 'OPEN' })}
          >
            Publish and open for students
          </Button>
        )}
      </div>
    </Card>
  )
}

export default function QuestionsPage() {
  return (
    <ResourceManager
      art="questions"
      resource={adminQuestions}
      title="Assessment questions"
      description="Add scored RIASEC choice questions or written RIASEC questions for all six dimensions, plus academic strengths, personal values, and preferences."
      noun="question"
      plural="questions"
      nameOf={nameOf}
      topContent={<AssessmentAvailability />}
      filters={[
        { key: 'status', label: 'Status', allLabel: 'All statuses', options: ['ACTIVE', 'INACTIVE'] },
        { key: 'category', label: 'Category', allLabel: 'All categories', options: QUESTION_CATEGORIES },
      ]}
      columns={COLUMNS}
      actions={actions}
      fields={FIELDS}
      transform={transform}
      preview={(values) => <QuestionPreview values={values} />}
      details={details}
    />
  )
}
