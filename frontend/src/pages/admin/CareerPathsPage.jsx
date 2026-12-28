import { useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ResourceManager from '../../components/admin/ResourceManager.jsx'
import { CareerPathPreview } from '../../components/admin/previews.jsx'
import { parentOptions, statusActions } from '../../components/admin/statusActions.js'
import { StatusBadge } from '../../components/common/Badge.jsx'
import { DELETABLE_RECORD_STATUSES } from '../../constants/options.js'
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

const actions = statusActions('career path', { suspendReason: true, allowDelete: true })
const titleOf = (item) => item.title

export default function CareerPathsPage() {
  const dispatch = useDispatch()
  const faculties = useSelector(adminFaculties.select).options

  useEffect(() => {
    dispatch(adminFaculties.thunks.fetchOptions())
  }, [dispatch])

  const fields = useMemo(
    () => [
      { name: 'title', label: 'Title', required: true, maxLength: 150, icon: 'briefcase', section: 'The career', placeholder: 'For example, Software developer' },
      { name: 'slug', label: 'Slug', required: true, slugFrom: 'title', maxLength: 150, icon: 'link', section: 'The career', hint: 'The short name used in web addresses. It is filled in from the title.' },
      {
        name: 'faculty',
        label: 'Faculty',
        type: 'select',
        required: true,
        parent: true,
        section: 'The career',
        icon: 'book',
        placeholder: 'Choose a faculty',
        options: (record) => parentOptions(faculties, record?.faculty),
        hint: 'Only active faculties can be chosen.',
      },
      { name: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 2000, rows: 5, section: 'The career' },
      { name: 'requiredSkills', label: 'Required skills', type: 'tags', section: 'What the work involves', placeholder: 'For example, programming' },
      { name: 'responsibilities', label: 'Responsibilities', type: 'tags', section: 'What the work involves', placeholder: 'For example, design systems' },
      { name: 'workSettings', label: 'Work settings', type: 'tags', section: 'What the work involves', placeholder: 'For example, hospital' },
    ],
    [faculties],
  )

  const preview = (values) => (
    <CareerPathPreview values={values} faculty={faculties.find((item) => item._id === values.faculty)?.name} />
  )

  const filters = [
    { key: 'status', label: 'Status', allLabel: 'All statuses', options: DELETABLE_RECORD_STATUSES },
    {
      key: 'faculty',
      label: 'Faculty',
      allLabel: 'All faculties',
      options: faculties.map((item) => ({ value: item._id, label: item.name })),
    },
  ]

  return (
    <ResourceManager
      art="journey"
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
      preview={preview}
      details={details}
    />
  )
}
