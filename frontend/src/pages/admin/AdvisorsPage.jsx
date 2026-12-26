import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { AdvisorPreview } from '../../components/admin/previews.jsx'
import { statusActions } from '../../components/admin/statusActions.js'
import { StatusBadge } from '../../components/common/Badge.jsx'
import RemoteImage from '../../components/common/RemoteImage.jsx'
import { RECORD_STATUSES } from '../../constants/options.js'
import { adminAdvisors } from '../../redux/admin/advisorManagementSlice.js'
import { formatDateTime, plural } from '../../utils/format.js'

const FIELDS = [
  { name: 'fullName', label: 'Full name', required: true, maxLength: 150, icon: 'user', section: 'The advisor' },
  { name: 'experienceYears', label: 'Years of experience', type: 'number', required: true, min: 0, half: true, icon: 'calendar', section: 'The advisor' },
  { name: 'profileImage', label: 'Photo address', type: 'image', shape: 'round', section: 'The advisor' },
  { name: 'email', label: 'Email', type: 'email', required: true, half: true, icon: 'mail', section: 'How students reach them' },
  { name: 'phone', label: 'Phone', required: true, half: true, icon: 'phone', section: 'How students reach them', placeholder: '+252 …' },
  { name: 'specialization', label: 'Specialization', type: 'tags', required: true, section: 'Expertise', placeholder: 'For example, Engineering' },
  { name: 'qualifications', label: 'Qualifications', type: 'tags', section: 'Expertise', placeholder: 'For example, MSc Education' },
  { name: 'languages', label: 'Languages', type: 'tags', section: 'Expertise', hint: 'Press Enter after each one. Left empty, a new advisor is recorded as speaking English.', placeholder: 'For example, Somali' },
  { name: 'bio', label: 'Biography', type: 'textarea', required: true, maxLength: 2000, rows: 5, section: 'Expertise' },
]

const details = (item) => [
  ['Photo', item.profileImage && <RemoteImage key="photo" src={item.profileImage} icon="user" className="size-24 rounded-full border border-line" />],
  ['Name', item.fullName],
  ['Status', <StatusBadge key="status" status={item.status} />],
  ['Email', item.email],
  ['Phone', item.phone],
  ['Specialization', item.specialization],
  ['Experience', plural(item.experienceYears || 0, 'year')],
  ['Qualifications', item.qualifications],
  ['Languages', item.languages],
  ['Biography', item.bio],
  ['Added', formatDateTime(item.createdAt)],
]

const COLUMNS = [
  {
    header: 'Advisor',
    cell: (item) => (
      <span className="flex items-center gap-3 font-medium">
        <RemoteImage src={item.profileImage} icon="user" fit="cover" className="size-10 shrink-0 rounded-full border border-line" />
        {item.fullName}
      </span>
    ),
  },
  { header: 'Contact', cell: (item) => <>{item.email}<span className="block text-muted">{item.phone}</span></> },
  { header: 'Specialization', cell: (item) => item.specialization?.join(', ') },
  { header: 'Status', cell: (item) => <StatusBadge status={item.status} /> },
]

const actions = statusActions('advisor', { suspendReason: true })
const nameOf = (item) => item.fullName

export default function AdvisorsPage() {
  return (
    <ResourceManager
      art="advisors"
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
      preview={(values) => <AdvisorPreview values={values} />}
      details={details}
    />
  )
}
