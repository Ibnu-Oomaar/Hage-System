import { useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { FacultyPreview } from '../../components/admin/previews.jsx'
import { parentOptions, statusActions } from '../../components/admin/statusActions.js'
import { StatusBadge } from '../../components/common/Badge.jsx'
import RemoteImage from '../../components/common/RemoteImage.jsx'
import { DELETABLE_RECORD_STATUSES } from '../../constants/options.js'
import { adminDepartments } from '../../redux/admin/departmentSlice.js'
import { adminFaculties } from '../../redux/admin/facultySlice.js'
import { formatDateTime } from '../../utils/format.js'

const details = (item) => [
  ['Picture', item.image && <RemoteImage key="picture" src={item.image} fit="cover" icon="image" className="h-32 w-full max-w-xs rounded-xl border border-line" />],
  ['Name', item.name],
  ['Slug', item.slug],
  ['Status', <StatusBadge key="status" status={item.status} />],
  ['Department', item.department?.name],
  ['University', item.department?.university?.name],
  ['Description', item.description],
  ['Added', formatDateTime(item.createdAt)],
  ['Last changed', formatDateTime(item.updatedAt)],
]

const COLUMNS = [
  {
    header: 'Faculty',
    cell: (item) => (
      <span className="flex items-center gap-3 font-medium">
        <RemoteImage src={item.image} icon="book" fit="cover" className="size-10 shrink-0 rounded-xl border border-line" />
        {item.name}
      </span>
    ),
  },
  { header: 'Department', cell: (item) => item.department?.name || 'Missing' },
  { header: 'University', cell: (item) => item.department?.university?.name || '' },
  { header: 'Status', cell: (item) => <StatusBadge status={item.status} /> },
]

const actions = statusActions('faculty', { suspendReason: true, allowDelete: true })

export default function FacultiesPage() {
  const dispatch = useDispatch()
  const departments = useSelector(adminDepartments.select).options

  useEffect(() => {
    dispatch(adminDepartments.thunks.fetchOptions())
  }, [dispatch])

  const fields = useMemo(
    () => [
      { name: 'name', label: 'Name', required: true, maxLength: 150, icon: 'book', section: 'About the faculty' },
      { name: 'slug', label: 'Slug', required: true, slugFrom: 'name', maxLength: 150, icon: 'link', section: 'About the faculty', hint: 'The short name used in web addresses. It is filled in from the name.' },
      {
        name: 'department',
        label: 'Department',
        type: 'select',
        required: true,
        parent: true,
        section: 'About the faculty',
        icon: 'layers',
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
        rows: 6,
        section: 'About the faculty',
        hint: 'Say what students study and the skills they build. Recommendations match on this text.',
      },
      { name: 'image', label: 'Image address', type: 'image', section: 'Picture', maxLength: 2000 },
    ],
    [departments],
  )

  const preview = (values) => (
    <FacultyPreview values={values} department={departments.find((item) => item._id === values.department)} />
  )

  const filters = [
    { key: 'status', label: 'Status', allLabel: 'All statuses', options: DELETABLE_RECORD_STATUSES },
    {
      key: 'department',
      label: 'Department',
      allLabel: 'All departments',
      options: departments.map((item) => ({ value: item._id, label: item.name })),
    },
  ]

  return (
    <ResourceManager
      art="library"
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
      preview={preview}
      details={details}
    />
  )
}
