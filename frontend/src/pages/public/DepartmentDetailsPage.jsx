import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import { FacultyCard } from '../../components/catalog/Cards.jsx'
import DetailFrame from '../../components/catalog/DetailFrame.jsx'
import RemoteImage from '../../components/common/RemoteImage.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { departmentCatalog } from '../../redux/user/departmentSlice.js'
import { facultyCatalog } from '../../redux/user/facultySlice.js'
import { safeUrl } from '../../utils/format.js'

export default function DepartmentDetailsPage() {
  const { departmentId } = useParams()
  const dispatch = useDispatch()
  const enabled = isCatalogEnabled('departments')
  const facultiesEnabled = isCatalogEnabled('faculties')
  const { current: department, currentStatus, currentError } = useSelector(departmentCatalog.select)
  const { options: faculties, optionsStatus } = useSelector(facultyCatalog.select)

  const load = useCallback(() => {
    if (enabled) dispatch(departmentCatalog.thunks.fetchOne(departmentId))
    if (facultiesEnabled) dispatch(facultyCatalog.thunks.fetchOptions({ department: departmentId }))
  }, [departmentId, dispatch, enabled, facultiesEnabled])

  useEffect(load, [load])

  return (
    <DetailFrame
      listPath="/departments"
      listLabel="Departments"
      title={department?.name}
      enabled={enabled}
      envName="VITE_DEPARTMENTS_ENDPOINT"
      unavailableText="Department profiles are not open to visitors yet."
      status={currentStatus}
      error={currentError}
      onRetry={load}
    >
      {department && (
        <article>
          {safeUrl(department.image) && (
            <RemoteImage src={department.image} className="mb-6 h-48 w-full rounded-2xl sm:h-64" />
          )}
          <h1 className="text-3xl font-semibold sm:text-4xl">{department.name}</h1>
          {department.university?.name && (
            <p className="mt-2 text-accent-ink">
              <Link to={`/universities/${department.university._id}`} className="underline">
                {department.university.name}
              </Link>
            </p>
          )}
          <p className="mt-5 max-w-2xl whitespace-pre-line leading-7 text-muted">
            {department.description || 'No description has been added yet.'}
          </p>

          {facultiesEnabled && (
            <section className="mt-10" aria-labelledby="faculties-heading">
              <h2 id="faculties-heading" className="mb-4 text-xl font-semibold">Faculties in this department</h2>
              {optionsStatus === 'loading' && <LoadingBlock />}
              {optionsStatus === 'failed' && <p className="text-sm text-muted">Faculties could not be loaded.</p>}
              {optionsStatus === 'succeeded' && faculties.length === 0 && (
                <p className="text-sm text-muted">No faculties are listed yet.</p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {faculties.map((faculty) => (
                  <FacultyCard key={faculty._id} faculty={{ ...faculty, department: null }} />
                ))}
              </div>
            </section>
          )}
        </article>
      )}
    </DetailFrame>
  )
}
