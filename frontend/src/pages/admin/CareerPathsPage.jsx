import { useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { parentOptions, statusActions } from '../../components/admin/statusActions.js'
import { StatusBadge } from '../../components/common/Badge.jsx'
import { RECORD_STATUSES } from '../../constants/options.js'
import { adminCareerPaths } from '../../redux/admin/careerPathSlice.js'
import { adminFaculties } from '../../redux/admin/facultySlice.js'
import { formatDateTime } from '../../utils/format.js'

const details = (item) => [
  ['Title', item.title],
  ['Slug', item.slug],
  ['Status', <StatusBadge key="status" status={item.status} />],
  ['Faculty', item.faculty?.name],
  ['Description', item.description],
  ['Required skills', item.requiredSkills],
  ['Responsibilities', item.responsibilities],
  ['Work settings', item.workSettings],
  ['Added', formatDateTime(item.createdAt)],
  ['Last changed', formatDateTime(item.updatedAt)],
]

const COLUMNS = [
  { header: 'Career path', cell: (item) => <span className="font-medium">{item.title}</span> },
  { header: 'Faculty', cell: (item) => item.faculty?.name || 'Missing' },
  { header: 'Status', cell: (item) => <StatusBadge status={item.status} /> },
]

const actions = statusActions('career path', { suspendReason: true })
const titleOf = (item) => item.title

export default function CareerPathsPage() {
  const dispatch = useDispatch()
  const faculties = useSelector(adminFaculties.select).options

  useEffect(() => {
    dispatch(adminFaculties.thunks.fetchOptions())
  }, [dispatch])

  const fields = useMemo(
    () => [
      { name: 'title', label: 'Title', required: true },
      { name: 'slug', label: 'Slug', required: true, slugFrom: 'title', hint: 'Used in web addresses.' },
      {
        name: 'faculty',
        label: 'Faculty',
        type: 'select',
        required: true,
        parent: true,
        placeholder: 'Choose a faculty',
        options: (record) => parentOptions(faculties, record?.faculty),
        hint: 'Only active faculties can be chosen.',
      },
      { name: 'description', label: 'Description', type: 'textarea', required: true },
      { name: 'requiredSkills', label: 'Required skills', type: 'tags' },
      { name: 'responsibilities', label: 'Responsibilities', type: 'tags' },
      { name: 'workSettings', label: 'Work settings', type: 'tags', placeholder: 'For example, hospital' },
    ],
    [faculties],
  )

  const filters = [
    { key: 'status', label: 'Status', allLabel: 'All statuses', options: RECORD_STATUSES },
    {
      key: 'faculty',
      label: 'Faculty',
      allLabel: 'All faculties',
      options: faculties.map((item) => ({ value: item._id, label: item.name })),
    },
  ]

  return (
    <ResourceManager
      resource={adminCareerPaths}
      title="Career paths"
      description="Careers that a faculty can lead to."
      noun="career path"
      plural="career paths"
      nameOf={titleOf}
      searchLabel={{ label: 'Search by title' }}
      filters={filters}
      columns={COLUMNS}
      actions={actions}
      fields={fields}
      details={details}
    />
  )
}
