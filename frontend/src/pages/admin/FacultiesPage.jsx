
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

const EMPTY_OPTIONS = []

// ==========================================
// FACULTY DETAILS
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
  ['Department', item.department?.name || 'Missing'],
  ['University', item.department?.university?.name || 'Missing'],
  ['Description', item.description || 'No description available'],
  ['Added', formatDateTime(item.createdAt)],
  ['Last changed', formatDateTime(item.updatedAt)],
]

// ==========================================
// TABLE COLUMNS
// ==========================================

const COLUMNS = [
  {
    header: 'Faculty',
    cell: (item) => (
      <span className="flex items-center gap-3 font-medium">
        <RemoteImage
          src={item.image}
          icon="book"
          fit="cover"
          className="size-10 shrink-0 rounded-xl border border-line"
        />

        {item.name || 'Unnamed faculty'}
      </span>
    ),
  },
  {
    header: 'Department',
    cell: (item) => item.department?.name || 'Missing',
  },
  {
    header: 'University',
    cell: (item) => item.department?.university?.name || 'Missing',
  },
  {
    header: 'Status',
    cell: (item) => (
      <StatusBadge status={item.status} />
    ),
  },
]

// ==========================================
// FACULTY ACTIONS
// ==========================================

const actions = statusActions('faculty', {
  suspendReason: true,
  allowDelete: true,
})

// ==========================================
// FACULTIES PAGE
// ==========================================

export default function FacultiesPage() {
  const dispatch = useDispatch()

  // Safely retrieve departments from Redux
  const departmentOptions = useSelector(
    (state) => adminDepartments.selectOptions(state, {}).items
  )

  const departments = Array.isArray(departmentOptions)
    ? departmentOptions
    : EMPTY_OPTIONS

  // ==========================================
  // FETCH DEPARTMENTS
  // ==========================================

  useEffect(() => {
    dispatch(adminDepartments.thunks.fetchOptions())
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
        icon: 'book',
        section: 'About the faculty',
      },
      {
        name: 'slug',
        label: 'Slug',
        required: true,
        slugFrom: 'name',
        maxLength: 150,
        icon: 'link',
        section: 'About the faculty',
        hint: 'The short name used in web addresses. It is filled in from the name.',
      },
      {
        name: 'department',
        label: 'Department',
        type: 'select',
        required: true,
        parent: true,
        section: 'About the faculty',
        icon: 'layers',
        placeholder: 'Choose a department',

        options: (record) => {
          const availableDepartments = parentOptions(
            departments,
            record?.department
          )

          return availableDepartments.map((option) => {
            const selectedDepartment = departments.find(
              (item) => item._id === option.value
            )

            const universityName =
              selectedDepartment?.university?.name

            return {
              ...option,
              label: universityName
                ? `${option.label}, ${universityName}`
                : option.label,
            }
          })
        },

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
      {
        name: 'image',
        label: 'Image address',
        type: 'image',
        section: 'Picture',
        maxLength: 2000,
      },
    ],
    [departments],
  )

  // ==========================================
  // FACULTY PREVIEW
  // ==========================================

  const preview = (values) => {
    const selectedDepartment = departments.find(
      (item) => item._id === values.department
    )

    return (
      <FacultyPreview
        values={values}
        department={selectedDepartment}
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
      key: 'department',
      label: 'Department',
      allLabel: 'All departments',
      options: departments.map((item) => ({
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
