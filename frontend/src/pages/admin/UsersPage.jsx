import ResourceManager from '../../components/admin/ResourceManager.jsx'
import Badge, { StatusBadge } from '../../components/common/Badge.jsx'
import VerifiedTick from '../../components/common/VerifiedTick.jsx'
import { AUTH_PROVIDERS, USER_STATUSES } from '../../constants/options.js'
import { adminUsers } from '../../redux/admin/userManagementSlice.js'
import { formatDate, formatDateTime, humanize } from '../../utils/format.js'

const fullName = (item) => [item.firstName, item.lastName].filter(Boolean).join(' ') || item.email

// The backend rejects null here: text is cleared with "", and a phone cannot be cleared.
const FIELDS = [
  { name: 'firstName', label: 'First name', required: true, half: true, minLength: 2, maxLength: 50, icon: 'user', section: 'Name' },
  { name: 'lastName', label: 'Last name', required: true, half: true, minLength: 2, maxLength: 50, section: 'Name' },
  { name: 'phone', label: 'Phone', half: true, minLength: 7, maxLength: 20, cannotClear: true, icon: 'phone', section: 'Contact and place' },
  { name: 'city', label: 'City', half: true, maxLength: 100, clearWith: '', icon: 'pin', section: 'Contact and place', from: (record) => record.profile?.city },
  { name: 'country', label: 'Country', half: true, maxLength: 100, clearWith: '', icon: 'globe', section: 'Contact and place', from: (record) => record.profile?.country },
  { name: 'bio', label: 'About', type: 'textarea', maxLength: 300, clearWith: '', section: 'About', from: (record) => record.profile?.bio },
]

const details = (item) => [
  ['Name', fullName(item)],
  ['Email', item.email],
  ['Status', <StatusBadge key="status" status={item.status} />],
  ['Email verified', item.isEmailVerified ? 'Yes' : 'No'],
  ['Sign-in method', humanize(item.authProvider)],
  ['Phone', item.phone],
  ['City', item.profile?.city],
  ['Country', item.profile?.country],
  ['About', item.profile?.bio],
  ['Interests', item.studentPreferences?.interests],
  ['Strengths', item.studentPreferences?.strengths],
  ['Joined', formatDateTime(item.createdAt)],
]

const COLUMNS = [
  { header: 'Student', cell: (item) => (
    <span className="font-medium">
      {fullName(item)} <VerifiedTick show={item.isEmailVerified} />
    </span>
  ) },
  { header: 'Email', cell: (item) => <span className="break-all">{item.email}</span> },
  { header: 'Verified', cell: (item) => <Badge tone={item.isEmailVerified ? 'success' : 'warning'}>{item.isEmailVerified ? 'Yes' : 'No'}</Badge> },
  { header: 'Joined', cell: (item) => formatDate(item.createdAt) },
  { header: 'Status', cell: (item) => <StatusBadge status={item.status} /> },
]

function actions(item) {
  if (item.status === 'DELETED') return []
  return [
    item.status === 'SUSPENDED'
      ? {
          action: 'activate',
          label: 'Activate',
          message: 'The student can sign in again.',
          done: 'Activated the account.',
        }
      : {
          action: 'suspend',
          label: 'Suspend',
          destructive: true,
          reason: { minLength: 5, maxLength: 500 },
          message: 'The student cannot sign in until you activate the account.',
          done: 'Suspended the account.',
        },
    {
      action: 'remove',
      label: 'Delete',
      destructive: true,
      message: 'The account is marked deleted and cannot be restored from this app.',
      done: 'Deleted the account.',
    },
  ]
}

export default function UsersPage() {
  return (
    <ResourceManager
      art="assessment"
      resource={adminUsers}
      title="Students"
      description="Accounts created by students."
      noun="student"
      plural="students"
      nameOf={fullName}
      canCreate={false}
      searchLabel={{ label: 'Search students' }}
      filters={[
        { key: 'status', label: 'Status', allLabel: 'All statuses', options: USER_STATUSES },
        { key: 'authProvider', label: 'Sign-in method', allLabel: 'All sign-in methods', options: AUTH_PROVIDERS },
      ]}
      columns={COLUMNS}
      actions={actions}
      fields={FIELDS}
      details={details}
    />
  )
}
