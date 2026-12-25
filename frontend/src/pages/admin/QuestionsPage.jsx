import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { StatusBadge } from '../../components/common/Badge.jsx'
import { QUESTION_CATEGORIES, QUESTION_TYPES } from '../../constants/options.js'
import { adminQuestions } from '../../redux/admin/assessmentQuestionSlice.js'
import { formatDateTime, humanize, truncate } from '../../utils/format.js'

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
