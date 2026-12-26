import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { QuestionPreview } from '../../components/admin/previews.jsx'
import { StatusBadge } from '../../components/common/Badge.jsx'
import { QUESTION_CATEGORIES, QUESTION_TYPES, RIASEC_DIMENSIONS } from '../../constants/options.js'
import { adminQuestions } from '../../redux/admin/assessmentQuestionSlice.js'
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

export default function QuestionsPage() {
  return (
    <ResourceManager
      art="questions"
      resource={adminQuestions}
      title="Assessment questions"
      description="Add scored RIASEC questions for all six dimensions, plus academic strengths, personal values, and preferences."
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
      preview={(values) => <QuestionPreview values={values} />}
      details={details}
    />
  )
}
