
import { useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { DepartmentPreview } from '../../components/admin/previews.jsx'
import { parentOptions, statusActions } from '../../components/admin/statusActions.js'
import { StatusBadge } from '../../components/common/Badge.jsx'
import RemoteImage from '../../components/common/RemoteImage.jsx'

import { DELETABLE_RECORD_STATUSES } from '../../constants/options.js'

import { adminDepartments } from '../../redux/admin/departmentSlice.js'
import { adminUniversities } from '../../redux/admin/universitySlice.js'

import { formatDateTime } from '../../utils/format.js'

const EMPTY_OPTIONS = []

// ==========================================
// DEPARTMENT DETAILS
// ==========================================

const details = (item) => [
  [
    'Picture',
    item.image ? (
      <RemoteImage
        key="picture"
        src={item.image}
        fit="cover"
        icon="image"
        className="h-32 w-full max-w-xs rounded-xl border border-line"
      />
    ) : null,
  ],
  ['Name', item.name || 'N/A'],
  ['Slug', item.slug || 'N/A'],
  [
    'Status',
    <StatusBadge
      key="status"
      status={item.status}
    />,
  ],
  ['University', item.university?.name || 'Missing'],
  ['Description', item.description || 'No description available'],
  ['Added', formatDateTime(item.createdAt)],
  ['Last changed', formatDateTime(item.updatedAt)],
]

// ==========================================
// TABLE COLUMNS
// ==========================================

const COLUMNS = [
  {
    header: 'Department',
    cell: (item) => (
      <span className="flex items-center gap-3 font-medium">
        <RemoteImage
          src={item.image}
          icon="layers"
          fit="cover"
          className="size-10 shrink-0 rounded-xl border border-line"
        />

        {item.name || 'Unnamed department'}
      </span>
    ),
  },
  {
    header: 'University',
    cell: (item) => item.university?.name || 'Missing',
  },
  {
    header: 'Status',
    cell: (item) => (
      <StatusBadge status={item.status} />
    ),
  },
]

// ==========================================
// DEPARTMENT ACTIONS
// ==========================================

const actions = statusActions('department', {
  allowDelete: true,
})

// ==========================================
// DEPARTMENTS PAGE
// ==========================================

export default function DepartmentsPage() {
  const dispatch = useDispatch()

  // Safely retrieve university options from Redux
  const universityOptions = useSelector(
    (state) => adminUniversities.selectOptions(state, {}).items
  )

  const universities = Array.isArray(universityOptions)
    ? universityOptions
    : EMPTY_OPTIONS

  // ==========================================
  // FETCH UNIVERSITIES
  // ==========================================

  useEffect(() => {
    dispatch(adminUniversities.thunks.fetchOptions())
  }, [dispatch])

  // ==========================================
  // FORM FIELDS
  // ==========================================

  const fields = useMemo(
    () => [
      {
        name: 'name',
        label: 'Name',
        required: true,
        maxLength: 150,
        icon: 'layers',
        section: 'About the department',
      },
      {
        name: 'slug',
        label: 'Slug',
        required: true,
        slugFrom: 'name',
        maxLength: 150,
        icon: 'link',
        section: 'About the department',
        hint: 'The short name used in web addresses. It is filled in from the name.',
      },
      {
        name: 'university',
        label: 'University',
        type: 'select',
        required: true,
        parent: true,
        section: 'About the department',
        icon: 'building',
        placeholder: 'Choose a university',
        options: (record) =>
          parentOptions(universities, record?.university),
        hint: 'Only active universities can be chosen.',
      },
      {
        name: 'description',
        label: 'Description',
        type: 'textarea',
        required: true,
        maxLength: 2000,
        rows: 5,
        section: 'About the department',
      },
      {
        name: 'image',
        label: 'Image address',
        type: 'image',
        section: 'Picture',
        maxLength: 2000,
      },
    ],
    [universities],
  )

  // ==========================================
  // DEPARTMENT PREVIEW
  // ==========================================

  const preview = (values) => {
    const selectedUniversity = universities.find(
      (item) => item._id === values.university
    )

    return (
      <DepartmentPreview
        values={values}
        university={selectedUniversity?.name || ''}
      />
    )
  }

  // ==========================================
  // FILTERS
  // ==========================================

  const filters = [
    {
      key: 'status',
      label: 'Status',
      allLabel: 'All statuses',
      options: Array.isArray(DELETABLE_RECORD_STATUSES)
        ? DELETABLE_RECORD_STATUSES
        : [],
    },
    {
      key: 'university',
      label: 'University',
      allLabel: 'All universities',
      options: universities.map((item) => ({
        value: item._id,
        label: item.name,
      })),
    },
  ]

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <ResourceManager
      art="library"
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
      preview={preview}
      details={details}
    />
  )
}
