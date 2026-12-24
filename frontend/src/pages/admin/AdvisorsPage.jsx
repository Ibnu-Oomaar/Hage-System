import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { statusActions } from '../../components/admin/statusActions.js'
import { StatusBadge } from '../../components/common/Badge.jsx'
import { RECORD_STATUSES } from '../../constants/options.js'
import { adminAdvisors } from '../../redux/admin/advisorManagementSlice.js'
import { formatDateTime, plural } from '../../utils/format.js'

const FIELDS = [
  { name: 'fullName', label: 'Full name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true, half: true },
  { name: 'phone', label: 'Phone', required: true, half: true },
  { name: 'specialization', label: 'Specialization', type: 'tags', required: true, placeholder: 'For example, Engineering' },
  { name: 'experienceYears', label: 'Years of experience', type: 'number', required: true, min: 0, half: true },
  { name: 'bio', label: 'Biography', type: 'textarea', required: true, maxLength: 2000 },
  { name: 'qualifications', label: 'Qualifications', type: 'tags' },
  { name: 'languages', label: 'Languages', type: 'tags', hint: 'Left empty, a new advisor is recorded as speaking English.' },
  { name: 'profileImage', label: 'Photo address', type: 'url', placeholder: 'https://' },
]

const details = (item) => [
  ['Name', item.fullName],
  ['Status', <StatusBadge key="status" status={item.status} />],
  ['Email', item.email],
  ['Phone', item.phone],
  ['Specialization', item.specialization],
  ['Experience', plural(item.experienceYears || 0, 'year')],
  ['Qualifications', item.qualifications],
  ['Languages', item.languages],
  ['Biography', item.bio],
  ['Photo', item.profileImage],
  ['Added', formatDateTime(item.createdAt)],
]

const COLUMNS = [
  { header: 'Advisor', cell: (item) => <span className="font-medium">{item.fullName}</span> },
  { header: 'Contact', cell: (item) => <>{item.email}<span className="block text-muted">{item.phone}</span></> },
  { header: 'Specialization', cell: (item) => item.specialization?.join(', ') },
  { header: 'Status', cell: (item) => <StatusBadge status={item.status} /> },
]

const actions = statusActions('advisor', { suspendReason: true })
const nameOf = (item) => item.fullName

export default function AdvisorsPage() {
  return (
    <ResourceManager
      resource={adminAdvisors}
      title="Career advisors"
      description="People students can contact. Advisors do not sign in to HAGE."
      noun="advisor"
      plural="advisors"
      nameOf={nameOf}
      searchLabel={{ param: 'specialization', label: 'Filter by exact specialization' }}
      filters={[{ key: 'status', label: 'Status', allLabel: 'All statuses', options: RECORD_STATUSES }]}
      columns={COLUMNS}
      actions={actions}
      fields={FIELDS}
      details={details}
    />
  )
}
