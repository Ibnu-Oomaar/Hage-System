import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { statusActions } from '../../components/admin/statusActions.js'
import { StatusBadge } from '../../components/common/Badge.jsx'
import { UNIVERSITY_FILTER_STATUSES } from '../../constants/options.js'
import { adminUniversities } from '../../redux/admin/universitySlice.js'
import { formatDateTime, locationText } from '../../utils/format.js'

const FIELDS = [
  { name: 'name', label: 'Name', required: true },
  { name: 'slug', label: 'Slug', required: true, slugFrom: 'name', hint: 'Used in web addresses. It must be unique.' },
  { name: 'description', label: 'Description', type: 'textarea', required: true },
  { name: 'city', label: 'City', required: true, half: true, from: (record) => record.location?.city },
  { name: 'country', label: 'Country', half: true, default: 'Somaliland', from: (record) => record.location?.country },
  { name: 'address', label: 'Address', from: (record) => record.location?.address },
  { name: 'website', label: 'Website', type: 'url', half: true, placeholder: 'https://' },
  { name: 'email', label: 'Email', type: 'email', half: true },
  { name: 'phone', label: 'Phone', half: true },
  { name: 'establishedYear', label: 'Established year', type: 'number', half: true, min: 1800, max: new Date().getFullYear() },
  { name: 'ranking', label: 'Somaliland ranking', type: 'number', half: true, min: 1, from: (record) => record.ranking?.somaliland },
  { name: 'logo', label: 'Logo image address', type: 'url', placeholder: 'https://' },
  { name: 'coverImage', label: 'Cover image address', type: 'url', placeholder: 'https://' },
]

/* The backend nests the address and ranking fields. */
function transform(body, record) {
  const { city, country, address, ranking, ...rest } = body
  const location = Object.fromEntries(Object.entries({ city, country, address }).filter(([, value]) => value !== undefined))
  return {
    ...rest,
    ...(Object.keys(location).length > 0 && { location }),
    ...(ranking !== undefined && (record || ranking !== null) && { ranking: { somaliland: ranking } }),
  }
}

const details = (item) => [
  ['Name', item.name],
  ['Slug', item.slug],
  ['Status', <StatusBadge key="status" status={item.status} />],
  ['Description', item.description],
  ['Address', item.location?.address],
  ['City', locationText(item.location)],
  ['Website', item.website],
  ['Email', item.email],
  ['Phone', item.phone],
  ['Established', item.establishedYear],
  ['Ranking', item.ranking?.somaliland],
  ['Added', formatDateTime(item.createdAt)],
  ['Last changed', formatDateTime(item.updatedAt)],
]

const COLUMNS = [
  { header: 'University', cell: (item) => <span className="font-medium">{item.name}</span> },
  { header: 'City', cell: (item) => locationText(item.location) },
  { header: 'Ranking', cell: (item) => item.ranking?.somaliland ?? '' },
  { header: 'Status', cell: (item) => <StatusBadge status={item.status} /> },
]

const actions = statusActions('university')

export default function UniversitiesPage() {
  return (
    <ResourceManager
      resource={adminUniversities}
      title="Universities"
      description="The universities that departments and faculties belong to."
      noun="university"
      plural="universities"
      searchLabel={{ label: 'Search by name or city' }}
      filters={[{ key: 'status', label: 'Status', allLabel: 'All statuses', options: UNIVERSITY_FILTER_STATUSES }]}
      columns={COLUMNS}
      actions={actions}
      // The status is changed with the Activate, Deactivate and Suspend buttons.
      fields={FIELDS}
      transform={transform}
      details={details}
    />
  )
}
