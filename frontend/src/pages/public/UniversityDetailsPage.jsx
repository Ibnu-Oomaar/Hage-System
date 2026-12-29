import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useParams } from 'react-router-dom'
import Cover from '../../components/art/Cover.jsx'
import { DepartmentCard } from '../../components/catalog/Cards.jsx'
import CompareBar from '../../components/catalog/CompareBar.jsx'
import DetailFrame from '../../components/catalog/DetailFrame.jsx'
import UniversityFaculties from '../../components/catalog/UniversityFaculties.jsx'
import Card from '../../components/common/Card.jsx'
import RemoteImage from '../../components/common/RemoteImage.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { departmentCatalog } from '../../redux/user/departmentSlice.js'
import { universityCatalog } from '../../redux/user/universitySlice.js'
import { locationText, safeUrl } from '../../utils/format.js'

function Facts({ university }) {
  const website = safeUrl(university.website)
  const facts = [
    ['Location', [university.location?.address, locationText(university.location)].filter(Boolean).join(', ')],
    ['Established', university.establishedYear],
    ['Somaliland ranking', university.ranking?.somaliland && `Number ${university.ranking.somaliland}`],
    ['Website', website && (
      <a href={website} target="_blank" rel="noreferrer" className="text-primary underline">
        {new URL(website).hostname}
      </a>
    )],
    ['Email', university.email && <a href={`mailto:${university.email}`} className="text-primary underline">{university.email}</a>],
    ['Phone', university.phone && <a href={`tel:${university.phone}`} className="text-primary underline">{university.phone}</a>],
  ].filter(([, value]) => value)

  if (facts.length === 0) return null
  return (
    <Card as="aside" className="h-fit">
      <dl className="space-y-3 text-sm">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted">{label}</dt>
            <dd className="break-words font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

export default function UniversityDetailsPage() {
  const { universityId } = useParams()
  const dispatch = useDispatch()
  const enabled = isCatalogEnabled('universities')
  const departmentsEnabled = isCatalogEnabled('departments')
  const { record: university, status: currentStatus, error: currentError } = useSelector((state) => universityCatalog.selectOne(state, universityId))
  const { items: departments, status: optionsStatus } = useSelector((state) => departmentCatalog.selectOptions(state, { university: universityId }))

  const load = useCallback(() => {
    if (enabled) dispatch(universityCatalog.thunks.fetchOne(universityId))
    if (departmentsEnabled) dispatch(departmentCatalog.thunks.fetchOptions({ university: universityId }))
  }, [departmentsEnabled, dispatch, enabled, universityId])

  useEffect(load, [load])

  return (
    <DetailFrame
      listPath="/universities"
      listLabel="Universities"
      title={university?.name}
      enabled={enabled}
      envName="VITE_UNIVERSITIES_ENDPOINT"
      unavailableText="University profiles are not open to visitors yet."
      status={currentStatus}
      error={currentError}
      onRetry={load}
    >
      {university && (
        <article>
          <Cover src={university.coverImage} art="campus" className="rise mb-6 h-52 w-full rounded-3xl sm:h-72" />
          <header className="mb-6 flex items-center gap-4">
            <RemoteImage src={university.logo} fit="contain" className="size-16 shrink-0 rounded-2xl border border-line" />
            <h1 className="text-3xl font-semibold sm:text-4xl">{university.name}</h1>
          </header>

          <div className="grid gap-6 md:grid-cols-[1fr_18rem]">
            <div>
              <h2 className="text-xl font-semibold">About the university</h2>
              <p className="mt-2 whitespace-pre-line leading-7 text-muted">
                {university.description || 'No description has been added yet.'}
              </p>
            </div>
            <Facts university={university} />
          </div>

          {departmentsEnabled && (
            <section className="mt-10" aria-labelledby="departments-heading">
              <h2 id="departments-heading" className="mb-4 text-xl font-semibold">Departments</h2>
              {optionsStatus === 'loading' && <LoadingBlock />}
              {optionsStatus === 'failed' && <p className="text-sm text-muted">Departments could not be loaded.</p>}
              {optionsStatus === 'succeeded' && departments.length === 0 && (
                <p className="text-sm text-muted">No departments are listed yet.</p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {departments.map((department) => (
                  <DepartmentCard key={department._id} department={{ ...department, university: null }} />
                ))}
              </div>
            </section>
          )}

          {departmentsEnabled && isCatalogEnabled('faculties') && optionsStatus === 'succeeded' && departments.length > 0 && (
            <UniversityFaculties key={university._id} departments={departments} />
          )}
          <CompareBar />
        </article>
      )}
    </DetailFrame>
  )
}
