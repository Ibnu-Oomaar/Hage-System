import { useCallback, useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import Button from '../../components/common/Button.jsx'
import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { StatusBadge } from '../../components/common/Badge.jsx'
import { Alert } from '../../components/feedback/States.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { QUESTION_CATEGORIES, QUESTION_TYPES } from '../../constants/options.js'
import { adminQuestions } from '../../redux/admin/assessmentQuestionSlice.js'
import { assessmentQuestionApi } from '../../services/api/admin/assessmentQuestionApi.js'
import { formatDateTime, humanize, truncate } from '../../utils/format.js'

function AssessmentSettings() {
  const questionMutationStatus = useSelector((state) => state.adminQuestions.mutationStatus)
  const previousMutationStatus = useRef(questionMutationStatus)
  const [settings, setSettings] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  const refresh = useCallback(() => {
    assessmentQuestionApi.getSettings().then((nextSettings) => {
      setSettings(nextSettings)
      setError(null)
      setStatus('succeeded')
    }).catch((loadError) => {
      setError(loadError)
      setStatus('failed')
    })
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    const didMutate = previousMutationStatus.current !== 'succeeded' && questionMutationStatus === 'succeeded'
    previousMutationStatus.current = questionMutationStatus
    if (didMutate) refresh()
  }, [questionMutationStatus, refresh])

  function retry() {
    setStatus('loading')
    refresh()
  }

  async function update(data) {
    setSaving(true)
    setError(null)
    try {
      setSettings(await assessmentQuestionApi.updateSettings(data))
    } catch (updateError) {
      setError(updateError)
    } finally {
      setSaving(false)
    }
  }

  if (status === 'loading') return <div className="mt-3"><LoadingBlock label="Loading assessment settings…" /></div>
  if (status === 'failed') {
    return (
      <div className="mt-3">
        <Alert tone="error">{error?.message || 'Assessment settings could not be loaded.'}</Alert>
        <Button className="mt-2" variant="secondary" onClick={retry}>Retry</Button>
      </div>
    )
  }

  const { assessment, activeQuestionCount } = settings
  const canOpen = assessment.publicationStatus === 'PUBLISHED' && activeQuestionCount > 0

  return (
    <div className="mt-3 rounded-xl border border-line bg-card p-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="flex items-center gap-2">
          Publication <StatusBadge status={assessment.publicationStatus} />
        </span>
        <span className="flex items-center gap-2">
          Student access <StatusBadge status={assessment.accessStatus} />
        </span>
        <span className="text-muted">{activeQuestionCount} active {activeQuestionCount === 1 ? 'question' : 'questions'}</span>
        <Button
          size="sm"
          variant="secondary"
          loading={saving}
          onClick={() => update({
            publicationStatus: assessment.publicationStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
          })}
        >
          {assessment.publicationStatus === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
        </Button>
        <Button
          size="sm"
          variant={assessment.accessStatus === 'OPEN' ? 'danger' : 'primary'}
          loading={saving}
          disabled={assessment.accessStatus !== 'OPEN' && !canOpen}
          onClick={() => update({ accessStatus: assessment.accessStatus === 'OPEN' ? 'CLOSED' : 'OPEN' })}
        >
          {assessment.accessStatus === 'OPEN' ? 'Close to students' : 'Open to students'}
        </Button>
      </div>
      {error && <Alert tone="error" className="mt-3">{error.message}</Alert>}
      {activeQuestionCount === 0 && (
        <p className="mt-2 text-xs text-muted">Add and activate at least one question before publishing.</p>
      )}
    </div>
  )
}

const isChoice = (values) => values.questionType !== 'TEXT'

const FIELDS = [
  { name: 'question', label: 'Question', type: 'textarea', required: true, maxLength: 1000, hint: 'Each question must be worded differently.' },
  { name: 'description', label: 'Help text', type: 'textarea', maxLength: 500 },
  {
    name: 'category',
    label: 'Category',
    type: 'select',
    required: true,
    half: true,
    options: QUESTION_CATEGORIES.map((value) => ({ value, label: humanize(value) })),
    placeholder: 'Choose a category',
  },
  {
    name: 'questionType',
    label: 'Answer type',
    type: 'select',
    required: true,
    half: true,
    default: 'SINGLE_CHOICE',
    options: QUESTION_TYPES.map((value) => ({ value, label: humanize(value) })),
  },
  { name: 'options', label: 'Options', type: 'options', when: isChoice },
  { name: 'order', label: 'Position in the assessment', type: 'number', required: true, min: 1, half: true },
  { name: 'isRequired', label: 'Students must answer this', type: 'checkbox', default: true, half: true },
]

const details = (item) => [
  ['Question', item.question],
  ['Help text', item.description],
  ['Status', <StatusBadge key="status" status={item.status} />],
  ['Category', humanize(item.category)],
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

export default function QuestionsPage() {
  return (
    <ResourceManager
      resource={adminQuestions}
      title="Assessment questions"
      description="The questions students answer. Their scores feed the recommendations."
      headerContent={<AssessmentSettings />}
      noun="question"
      plural="questions"
      nameOf={nameOf}
      filters={[
        { key: 'status', label: 'Status', allLabel: 'All statuses', options: ['ACTIVE', 'INACTIVE'] },
        { key: 'category', label: 'Category', allLabel: 'All categories', options: QUESTION_CATEGORIES },
      ]}
      columns={COLUMNS}
      actions={actions}
      fields={FIELDS}
      transform={transform}
      details={details}
    />
  )
}
