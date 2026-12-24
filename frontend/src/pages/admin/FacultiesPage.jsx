import { useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { parentOptions, statusActions } from '../../components/admin/statusActions.js'
import { StatusBadge } from '../../components/common/Badge.jsx'
import { RECORD_STATUSES } from '../../constants/options.js'
import { adminDepartments } from '../../redux/admin/departmentSlice.js'
import { adminFaculties } from '../../redux/admin/facultySlice.js'
import { formatDateTime } from '../../utils/format.js'

const details = (item) => [
  ['Name', item.name],
  ['Slug', item.slug],
  ['Status', <StatusBadge key="status" status={item.status} />],
  ['Department', item.department?.name],
  ['University', item.department?.university?.name],
  ['Description', item.description],
  ['Image', item.image],
  ['Added', formatDateTime(item.createdAt)],
  ['Last changed', formatDateTime(item.updatedAt)],
]

const COLUMNS = [
  { header: 'Faculty', cell: (item) => <span className="font-medium">{item.name}</span> },
  { header: 'Department', cell: (item) => item.department?.name || 'Missing' },
  { header: 'University', cell: (item) => item.department?.university?.name || '' },
  { header: 'Status', cell: (item) => <StatusBadge status={item.status} /> },
]

const actions = statusActions('faculty', { suspendReason: true })

export default function FacultiesPage() {
  const dispatch = useDispatch()
  const departments = useSelector(adminDepartments.select).options

  useEffect(() => {
    dispatch(adminDepartments.thunks.fetchOptions())
  }, [dispatch])

  const fields = useMemo(
    () => [
      { name: 'name', label: 'Name', required: true },
      { name: 'slug', label: 'Slug', required: true, slugFrom: 'name', hint: 'Used in web addresses.' },
      {
        name: 'department',
        label: 'Department',
        type: 'select',
        required: true,
        parent: true,
        placeholder: 'Choose a department',
        options: (record) =>
          parentOptions(departments, record?.department).map((option) => {
            const university = departments.find((item) => item._id === option.value)?.university?.name
            return university ? { ...option, label: `${option.label}, ${university}` } : option
          }),
        hint: 'Only active departments can be chosen.',
      },
      {
        name: 'description',
        label: 'Description',
        type: 'textarea',
        required: true,
        maxLength: 2000,
        hint: 'Say what students study and the skills they build. Recommendations match on this text.',
      },
      { name: 'image', label: 'Image address', type: 'url', placeholder: 'https://' },
    ],
    [departments],
  )

  const filters = [
    { key: 'status', label: 'Status', allLabel: 'All statuses', options: RECORD_STATUSES },
    {
      key: 'department',
      label: 'Department',
      allLabel: 'All departments',
      options: departments.map((item) => ({ value: item._id, label: item.name })),
    },
  ]

  return (
    <ResourceManager
      resource={adminFaculties}
      title="Faculties"
      description="What students can study. Each faculty belongs to one department."
      noun="faculty"
      plural="faculties"
      searchLabel={{ label: 'Search faculties' }}
      filters={filters}
      columns={COLUMNS}
      actions={actions}
      fields={fields}
      details={details}
    />
  )
}
