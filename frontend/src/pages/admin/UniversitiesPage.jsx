import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { UniversityPreview } from '../../components/admin/previews.jsx'
import { statusActions } from '../../components/admin/statusActions.js'
import { StatusBadge } from '../../components/common/Badge.jsx'
import RemoteImage from '../../components/common/RemoteImage.jsx'
import { UNIVERSITY_FILTER_STATUSES } from '../../constants/options.js'
import { adminUniversities } from '../../redux/admin/universitySlice.js'
import { formatDateTime, locationText } from '../../utils/format.js'

// The limits match the database, so a form that passes here is accepted there.
const FIELDS = [
  { name: 'name', label: 'Name', required: true, maxLength: 150, icon: 'building', section: 'About the university', placeholder: 'University of …' },
  { name: 'slug', label: 'Slug', required: true, slugFrom: 'name', maxLength: 150, icon: 'link', section: 'About the university', hint: 'The short name used in web addresses. It is filled in from the name and must be unique.' },
  { name: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 2000, rows: 5, section: 'About the university', placeholder: 'What the university is known for and who it serves.' },
  { name: 'establishedYear', label: 'Established year', type: 'number', half: true, min: 1800, max: new Date().getFullYear(), icon: 'calendar', section: 'About the university' },
  { name: 'ranking', label: 'Somaliland ranking', type: 'number', half: true, min: 1, icon: 'award', section: 'About the university', from: (record) => record.ranking?.somaliland },
  { name: 'city', label: 'City', required: true, half: true, icon: 'pin', section: 'Location', from: (record) => record.location?.city, placeholder: 'Hargeisa' },
  { name: 'country', label: 'Country', half: true, default: 'Somaliland', icon: 'globe', section: 'Location', from: (record) => record.location?.country },
  { name: 'address', label: 'Address', section: 'Location', from: (record) => record.location?.address, placeholder: 'Street or area' },
  { name: 'website', label: 'Website', type: 'url', icon: 'globe', section: 'Contact', placeholder: 'https://' },
  { name: 'email', label: 'Email', type: 'email', half: true, icon: 'mail', section: 'Contact' },
  { name: 'phone', label: 'Phone', half: true, icon: 'phone', section: 'Contact', placeholder: '+252 …' },
  { name: 'logo', label: 'Logo image address', type: 'image', shape: 'square', section: 'Pictures' },
  { name: 'coverImage', label: 'Cover image address', type: 'image', section: 'Pictures' },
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
  ['Cover', item.coverImage && <RemoteImage key="picture" src={item.coverImage} fit="cover" icon="image" className="h-32 w-full max-w-xs rounded-xl border border-line" />],
  ['Logo', item.logo && <RemoteImage key="logo" src={item.logo} fit="contain" icon="image" className="size-20 rounded-xl border border-line" />],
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
  {
    header: 'University',
    cell: (item) => (
      <span className="flex items-center gap-3 font-medium">
        <RemoteImage src={item.logo || item.coverImage} icon="building" fit="cover" className="size-10 shrink-0 rounded-xl border border-line" />
        {item.name}
      </span>
    ),
  },
  { header: 'City', cell: (item) => locationText(item.location) },
  { header: 'Ranking', cell: (item) => item.ranking?.somaliland ?? '' },
  { header: 'Status', cell: (item) => <StatusBadge status={item.status} /> },
]

const actions = statusActions('university', { allowDelete: true })

export default function UniversitiesPage() {
  return (
    <ResourceManager
      art="campus"
      resource={adminUniversities}
      title="Universities"
      description="The universities that departments and faculties belong to."
      noun="university"
      plural="universities"
      searchLabel={{ label: 'Search by name or city' }}
      filters={[{ key: 'status', label: 'Status', allLabel: 'All statuses', options: UNIVERSITY_FILTER_STATUSES }]}
      columns={COLUMNS}
      actions={actions}
      // Status changes and deletion are handled by the row actions.
      fields={FIELDS}
      transform={transform}
      preview={(values) => <UniversityPreview values={values} />}
      details={details}
    />
  )
}
