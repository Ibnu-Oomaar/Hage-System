import { useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { parentOptions, statusActions } from '../../components/admin/statusActions.js'
import { StatusBadge } from '../../components/common/Badge.jsx'
import { RECORD_STATUSES } from '../../constants/options.js'
import { adminDepartments } from '../../redux/admin/departmentSlice.js'
import { adminUniversities } from '../../redux/admin/universitySlice.js'
import { formatDateTime } from '../../utils/format.js'

const details = (item) => [
  ['Name', item.name],
  ['Slug', item.slug],
  ['Status', <StatusBadge key="status" status={item.status} />],
  ['University', item.university?.name],
  ['Description', item.description],
  ['Image', item.image],
  ['Added', formatDateTime(item.createdAt)],
  ['Last changed', formatDateTime(item.updatedAt)],
]

const COLUMNS = [
  { header: 'Department', cell: (item) => <span className="font-medium">{item.name}</span> },
  { header: 'University', cell: (item) => item.university?.name || 'Missing' },
  { header: 'Status', cell: (item) => <StatusBadge status={item.status} /> },
]

const actions = statusActions('department')

export default function DepartmentsPage() {
  const dispatch = useDispatch()
  const universities = useSelector(adminUniversities.select).options

  useEffect(() => {
    dispatch(adminUniversities.thunks.fetchOptions())
  }, [dispatch])

  const fields = useMemo(
    () => [
      { name: 'name', label: 'Name', required: true },
      { name: 'slug', label: 'Slug', required: true, slugFrom: 'name', hint: 'Used in web addresses.' },
      {
        name: 'university',
        label: 'University',
        type: 'select',
        required: true,
        parent: true,
        placeholder: 'Choose a university',
        options: (record) => parentOptions(universities, record?.university),
        hint: 'Only active universities can be chosen.',
      },
      { name: 'description', label: 'Description', type: 'textarea', required: true },
      { name: 'image', label: 'Image address', type: 'url', placeholder: 'https://' },
    ],
    [universities],
  )

  const filters = [
    { key: 'status', label: 'Status', allLabel: 'All statuses', options: RECORD_STATUSES },
    {
      key: 'university',
      label: 'University',
      allLabel: 'All universities',
      options: universities.map((item) => ({ value: item._id, label: item.name })),
    },
  ]

  return (
    <ResourceManager
      resource={adminDepartments}
      title="Departments"
      description="Each department belongs to one university."
      noun="department"
      plural="departments"
      searchLabel={{ label: 'Search departments' }}
      filters={filters}
      columns={COLUMNS}
      actions={actions}
      fields={fields}
      details={details}
    />
  )
}
