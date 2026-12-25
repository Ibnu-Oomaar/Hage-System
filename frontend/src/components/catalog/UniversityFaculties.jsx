import { useEffect, useState } from 'react'
import { facultyCatalogApi } from '../../services/api/user/catalogApi.js'
import { LoadingBlock } from '../feedback/Spinner.jsx'
import { FacultyCard } from './Cards.jsx'
import FacultyActions from './FacultyActions.jsx'

/*
 * The server filters faculties by department, not by university, so the faculties
 * of one university are collected department by department.
 */
export default function UniversityFaculties({ departments }) {
  const [state, setState] = useState({ key: '', items: [], failed: false })
  const key = departments.map((department) => department._id).join()

  useEffect(() => {
    if (!key) return undefined
    let current = true
    Promise.all(key.split(',').map((department) => facultyCatalogApi.list({ department, limit: 100 }))).then(
      (lists) => current && setState({ key, items: lists.flatMap((list) => list.items), failed: false }),
      () => current && setState({ key, items: [], failed: true }),
    )
    return () => {
      current = false
    }
  }, [key])

  const loading = state.key !== key

  return (
    <section className="mt-10" aria-labelledby="faculties-heading">
      <h2 id="faculties-heading" className="mb-4 text-xl font-semibold">Faculties</h2>
      {loading && <LoadingBlock />}
      {!loading && state.failed && <p className="text-sm text-muted">Faculties could not be loaded.</p>}
      {!loading && !state.failed && state.items.length === 0 && (
        <p className="text-sm text-muted">No faculties are listed yet.</p>
      )}
      {!loading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {state.items.map((faculty) => (
            <FacultyCard key={faculty._id} faculty={faculty}>
              <FacultyActions facultyId={faculty._id} />
            </FacultyCard>
          ))}
        </div>
      )}
    </section>
  )
}
