/* How a record will look to students, drawn from what is in the form. */
import { humanize, locationText } from '../../utils/format.js'
import Cover from '../art/Cover.jsx'
import Icon from '../common/Icon.jsx'
import RemoteImage from '../common/RemoteImage.jsx'

const frame = 'overflow-hidden rounded-2xl border border-line bg-card'
const Blank = ({ children }) => <span className="text-muted">{children}</span>

function Banner({ src, art, seed, children }) {
  return (
    <div className={frame}>
      <Cover src={src} art={art} seed={seed} className="h-32 w-full" />
      <div className="p-4">{children}</div>
    </div>
  )
}

function Chips({ items }) {
  if (!items?.length) return null
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {items.slice(0, 6).map((item) => (
        <li key={item} className="chip rounded-lg px-2 py-0.5 text-xs font-medium">{item}</li>
      ))}
    </ul>
  )
}

export function UniversityPreview({ values }) {
  const place = locationText({ city: values.city, country: values.country })
  return (
    <Banner src={values.coverImage} art="campus">
      <div className="flex items-center gap-3">
        <RemoteImage src={values.logo} fit="contain" className="size-11 shrink-0 rounded-xl border border-line bg-raised p-1" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{values.name || <Blank>University name</Blank>}</p>
          <p className="flex items-center gap-1 text-xs text-muted">
            <Icon name="pin" size={13} />
            {place || 'City'}
          </p>
        </div>
      </div>
    </Banner>
  )
}

export function DepartmentPreview({ values, university }) {
  return (
    <Banner src={values.image} seed={values.name}>
      <p className="truncate font-semibold">{values.name || <Blank>Department name</Blank>}</p>
      <p className="text-xs text-accent-ink">{university || <Blank>University</Blank>}</p>
    </Banner>
  )
}

export function FacultyPreview({ values, department }) {
  return (
    <Banner src={values.image} seed={values.name}>
      <p className="truncate font-semibold">{values.name || <Blank>Faculty name</Blank>}</p>
      <p className="text-xs">{department?.name || <Blank>Department</Blank>}</p>
      {department?.university?.name && <p className="text-xs text-accent-ink">{department.university.name}</p>}
    </Banner>
  )
}

export function CareerPathPreview({ values, faculty }) {
  return (
    <div className={`${frame} p-4`}>
      <p className="font-semibold">{values.title || <Blank>Career title</Blank>}</p>
      <p className="text-xs text-accent-ink">{faculty || <Blank>Faculty</Blank>}</p>
      <Chips items={values.requiredSkills} />
    </div>
  )
}

export function AdvisorPreview({ values }) {
  const years = Number(values.experienceYears)
  return (
    <div className={`${frame} p-4`}>
      <div className="flex items-center gap-3">
        <RemoteImage src={values.profileImage} icon="user" className="size-14 shrink-0 rounded-full border border-line" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{values.fullName || <Blank>Advisor name</Blank>}</p>
          <p className="text-xs text-muted">
            {values.experienceYears !== '' && years >= 0 ? `${years} ${years === 1 ? 'year' : 'years'} of experience` : 'Experience'}
          </p>
        </div>
      </div>
      <Chips items={values.specialization} />
    </div>
  )
}

export function QuestionPreview({ values }) {
  const single = values.questionType === 'SINGLE_CHOICE'
  const options = values.options?.filter((option) => option.label.trim()) || []
  return (
    <div className={`${frame} p-4`}>
      <p className="font-display text-lg font-semibold">{values.question || <Blank>Your question</Blank>}</p>
      <p className="text-xs text-muted">
        {values.category ? humanize(values.category) : 'Category'}
        {!single && values.questionType === 'MULTIPLE_CHOICE' && '. Choose all that apply'}
        {!values.isRequired && '. Optional'}
      </p>
      {values.description && <p className="mt-2 text-sm text-muted">{values.description}</p>}
      {values.questionType === 'TEXT' ? (
        <div className="mt-3 h-16 rounded-xl border border-line bg-page p-3 text-xs text-muted">Students type their answer here.</div>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {(options.length ? options : [{ key: 'none', label: 'Your options appear here' }]).map((option) => (
            <li key={option.key} className="flex items-center gap-2.5 rounded-xl border border-line bg-page px-3 py-2 text-sm">
              <span className={`size-4 shrink-0 border-2 border-muted/60 ${single ? 'rounded-full' : 'rounded'}`} aria-hidden="true" />
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
