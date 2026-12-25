import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import CompareBar from '../../components/catalog/CompareBar.jsx'
import DetailFrame from '../../components/catalog/DetailFrame.jsx'
import FacultyActions from '../../components/catalog/FacultyActions.jsx'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import RemoteImage from '../../components/common/RemoteImage.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { UnavailableState } from '../../components/feedback/States.jsx'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { facultyCatalog } from '../../redux/user/facultySlice.js'
import { fetchKnownFaculty } from '../../redux/user/savedFacultySlice.js'
import { selectUserSession } from '../../redux/user/userSelectors.js'
import { fetchCareerPaths } from '../../services/api/user/catalogApi.js'
import { safeUrl } from '../../utils/format.js'
import { hasSessionHint } from '../../utils/sessionHint.js'

function Chips({ label, items }) {
  if (!items?.length) return null
  return (
    <div className="mt-3">
      <p className="text-xs font-medium text-muted">{label}</p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {items.map((item) => (
          <li key={item} className="rounded-full border border-line bg-page px-2.5 py-0.5 text-xs">{item}</li>
        ))}
      </ul>
    </div>
  )
}

/** Careers come from the career-path records linked to this faculty. */
function CareerPaths({ facultyId }) {
  const [state, setState] = useState({ items: null, failed: false })

  useEffect(() => {
    let current = true
    fetchCareerPaths(facultyId).then(
      (items) => current && setState({ items, failed: false }),
      () => current && setState({ items: [], failed: true }),
    )
    return () => {
      current = false
    }
  }, [facultyId])

  return (
    <section className="mt-10" aria-labelledby="careers-heading">
      <h2 id="careers-heading" className="mb-4 text-xl font-semibold">Careers this can lead to</h2>
      {!state.items && <LoadingBlock />}
      {state.failed && <p className="text-sm text-muted">Career paths could not be loaded.</p>}
      {state.items?.length === 0 && !state.failed && (
        <p className="text-sm text-muted">No career paths are listed for this faculty yet.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {state.items?.map((career) => (
          <Card key={career._id}>
            <h3 className="font-semibold">{career.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{career.description}</p>
            <Chips label="Skills" items={career.requiredSkills} />
            <Chips label="What you would do" items={career.responsibilities} />
            <Chips label="Where you would work" items={career.workSettings} />
          </Card>
        ))}
      </div>
    </section>
  )
}

function Faculty({ faculty }) {
  const department = faculty.department && typeof faculty.department === 'object' ? faculty.department : null
  const university = department?.university && typeof department.university === 'object' ? department.university : null
  const website = safeUrl(university?.website)
  const question = `I am thinking about studying at the ${faculty.name} faculty. Here is how it is described: "${(faculty.description || '').slice(0, 1200)}" What would I likely study, which skills help, and what questions should I ask before choosing it?`

  return (
    <article>
      {safeUrl(faculty.image) && <RemoteImage src={faculty.image} className="mb-6 h-48 w-full rounded-2xl sm:h-64" />}
      <h1 className="text-3xl font-semibold sm:text-4xl">{faculty.name}</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <FacultyActions facultyId={faculty._id} size="md" />
        <Button to="/chat" state={{ draft: question }} icon="chat">
          Ask AI about this faculty
        </Button>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_18rem]">
        <div>
          <h2 className="text-xl font-semibold">What this faculty is</h2>
          <p className="mt-2 whitespace-pre-line leading-7 text-muted">
            {faculty.description || 'No description has been added yet.'}
          </p>
          <p className="mt-4 text-sm leading-6 text-muted">
            HAGE does not hold a course list for faculties yet. Ask the university which subjects you would take before you decide.
          </p>
        </div>

        {department && (
          <Card as="aside" className="h-fit">
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-muted">Department</dt>
                <dd className="font-medium">
                  <Link to={`/departments/${department._id}`} className="hover:text-primary">{department.name}</Link>
                </dd>
              </div>
              {university && (
                <div>
                  <dt className="text-muted">University</dt>
                  <dd className="font-medium">
                    <Link to={`/universities/${university._id}`} className="hover:text-primary">{university.name}</Link>
                  </dd>
                  {university.location?.city && <dd className="text-muted">{university.location.city}</dd>}
                </div>
              )}
              {website && (
                <div>
                  <dt className="text-muted">Website</dt>
                  <dd>
                    <a href={website} target="_blank" rel="noreferrer" className="break-all text-primary underline">
                      {new URL(website).hostname}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </Card>
        )}
      </div>

      {isCatalogEnabled('careerPaths') && <CareerPaths key={faculty._id} facultyId={faculty._id} />}
      <CompareBar />
    </article>
  )
}

export default function FacultyDetailsPage() {
  const { facultyId } = useParams()
  const dispatch = useDispatch()
  const catalog = isCatalogEnabled('faculties')
  const session = useSelector(selectUserSession)
  const fromCatalog = useSelector(facultyCatalog.select)
  const known = useSelector((state) => state.savedFaculty.known)
  const signedIn = session === 'authenticated'

  const load = useCallback(() => {
    if (catalog) dispatch(facultyCatalog.thunks.fetchOne(facultyId))
    else if (signedIn) dispatch(fetchKnownFaculty(facultyId))
  }, [catalog, dispatch, facultyId, signedIn])

  useEffect(load, [load])

  // Still finding out whether the visitor is signed in.
  const checking = !catalog && (session === 'checking' || (session === 'unknown' && hasSessionHint('user')))
  const current = known.id === facultyId ? known : { faculty: null, status: 'loading', error: null }
  const faculty = catalog ? fromCatalog.current : signedIn ? current.faculty : null
  const status = catalog ? fromCatalog.currentStatus : checking ? 'loading' : current.status
  const noSource = !catalog && !checking && (!signedIn || (current.status === 'succeeded' && !current.faculty))

  return (
    <DetailFrame
      listPath="/faculties"
      listLabel="Faculties"
      title={faculty?.name}
      enabled
      status={noSource ? 'succeeded' : status}
      error={catalog ? fromCatalog.currentError : current.error}
      onRetry={load}
    >
      {faculty && <Faculty faculty={faculty} />}
      {noSource && (
        <UnavailableState
          title="These details are not available yet"
          envName="VITE_FACULTIES_ENDPOINT"
          actions={!signedIn && <Button to="/login">Sign in</Button>}
        >
          {signedIn
            ? 'You can open the faculties you have saved or been recommended. This is not one of them.'
            : 'Faculty profiles are not open to visitors yet. Signed-in students can open faculties they have saved or been recommended.'}
        </UnavailableState>
      )}
    </DetailFrame>
  )
}
