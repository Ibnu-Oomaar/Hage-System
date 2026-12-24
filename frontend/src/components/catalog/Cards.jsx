import { Link } from 'react-router-dom'
import { locationText, truncate } from '../../utils/format.js'
import Icon from '../common/Icon.jsx'
import RemoteImage from '../common/RemoteImage.jsx'

const card = 'group relative flex flex-col rounded-2xl border border-line bg-card p-5 transition-colors hover:border-primary'
// The title link is stretched over the card, so the whole card is clickable.
const stretched = 'after:absolute after:inset-0 after:rounded-2xl group-hover:text-primary'

export function UniversityCard({ university }) {
  return (
    <article className={card}>
      <RemoteImage src={university.logo} fit="contain" className="mb-4 size-14 rounded-xl" />
      <h3 className="text-lg font-semibold">
        <Link to={`/universities/${university._id}`} className={stretched}>
          {university.name}
        </Link>
      </h3>
      {locationText(university.location) && (
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <Icon name="pin" size={14} />
          {locationText(university.location)}
        </p>
      )}
      {university.description && (
        <p className="mt-3 text-sm leading-6 text-muted">{truncate(university.description, 130)}</p>
      )}
    </article>
  )
}

export function DepartmentCard({ department }) {
  return (
    <article className={card}>
      <h3 className="text-lg font-semibold">
        <Link to={`/departments/${department._id}`} className={stretched}>
          {department.name}
        </Link>
      </h3>
      {department.university?.name && <p className="mt-1 text-sm text-accent-ink">{department.university.name}</p>}
      {department.description && (
        <p className="mt-3 text-sm leading-6 text-muted">{truncate(department.description, 150)}</p>
      )}
    </article>
  )
}

export function FacultyCard({ faculty, to, children }) {
  const department = faculty.department?.name
  const university = faculty.department?.university?.name
  return (
    <article className={card}>
      <h3 className="text-lg font-semibold">
        <Link to={to || `/faculties/${faculty._id}`} className={stretched}>
          {faculty.name}
        </Link>
      </h3>
      {(department || university) && (
        <p className="mt-1 text-sm leading-6">
          {department}
          {university && <span className="block text-accent-ink">{university}</span>}
        </p>
      )}
      {faculty.description && <p className="mt-3 text-sm leading-6 text-muted">{truncate(faculty.description, 140)}</p>}
      {children && <div className="relative z-10 mt-auto flex flex-wrap gap-2 pt-4">{children}</div>}
    </article>
  )
}
