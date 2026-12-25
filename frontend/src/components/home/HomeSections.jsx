import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { JOURNEY } from '../../constants/journey.js'
import { facultyCatalog } from '../../redux/user/facultySlice.js'
import { universityCatalog } from '../../redux/user/universitySlice.js'
import { FacultyCard, UniversityCard } from '../catalog/Cards.jsx'
import Badge from '../common/Badge.jsx'
import { PageSection, PillLink } from '../layout/PageParts.jsx'

/* The first three real records, or a plain statement that there is nothing to show yet. */
function Preview({ catalog, endpointKey, name, title, to, action, closedText, emptyText, card: RecordCard, prop }) {
  const dispatch = useDispatch()
  const enabled = isCatalogEnabled(endpointKey)
  const { options, optionsStatus } = useSelector(catalog.select)

  useEffect(() => {
    if (enabled) dispatch(catalog.thunks.fetchOptions({ limit: 3 }))
  }, [catalog, dispatch, enabled])

  let message = null
  if (!enabled) message = closedText
  else if (optionsStatus === 'failed') message = 'This list could not be loaded just now.'
  else if (optionsStatus === 'succeeded' && options.length === 0) message = emptyText
  else if (optionsStatus !== 'succeeded') message = 'Loading…'

  return (
    <PageSection name={name} title={title} className="max-w-5xl">
      {message ? (
        <p className="mx-auto mt-5 max-w-xl text-center leading-7 text-muted">{message}</p>
      ) : (
        <ul className="mt-8 grid gap-4 text-left sm:grid-cols-3">
          {options.slice(0, 3).map((record) => (
            <li key={record._id} className="grid">
              <RecordCard {...{ [prop]: record }} />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-center">
        <Link to={to} className="text-sm font-semibold text-primary hover:underline">{action}</Link>
      </p>
    </PageSection>
  )
}

const HELP = [
  {
    title: 'AI guidance',
    text: 'Describe your interests and strengths in your own words and get faculty suggestions with reasons. It is advice to check, not a decision.',
    to: '/guidance',
    action: 'Open AI guidance',
  },
  {
    title: 'Faculty comparison',
    text: 'Put two to four faculties side by side, then ask the AI to explain how they differ.',
    to: '/compare',
    action: 'Compare faculties',
  },
  {
    title: 'Career advisors',
    text: 'Reach a person who can answer the questions software cannot.',
    to: '/career-advisors',
    action: 'See career advisors',
    needs: 'careerAdvisors',
  },
]

export default function HomeSections() {
  return (
    <>
      <Preview
        catalog={universityCatalog}
        endpointKey="universities"
        name="Universities"
        title="Universities on HAGE"
        to="/universities"
        action="See all universities"
        closedText="The university list is not open to visitors yet."
        emptyText="Universities appear here once they are added."
        card={UniversityCard}
        prop="university"
      />
      <Preview
        catalog={facultyCatalog}
        endpointKey="faculties"
        name="Faculties"
        title="Faculties you can study"
        to="/faculties"
        action="See all faculties"
        closedText="The faculty list is not open to visitors yet. Signed-in students can ask for AI faculty suggestions."
        emptyText="Faculties appear here once they are added."
        card={FacultyCard}
        prop="faculty"
      />

      <PageSection name="How HAGE works" title="How HAGE works">
        <ol className="mt-8 flex flex-wrap justify-center gap-2">
          {JOURNEY.map((step, index) => (
            <li key={step.title} className="pill-light rounded-full px-4 py-2 text-sm">
              <span className="mr-2 text-muted">{index + 1}</span>
              {step.title}
            </li>
          ))}
        </ol>
        <p className="mt-6 text-center">
          <Link to="/how-it-works" className="text-sm font-semibold text-primary hover:underline">Read each step</Link>
        </p>
      </PageSection>

      <PageSection name="Help deciding" title="Help with deciding">
        <ul className="mt-8 divide-y divide-line border-y border-line text-left">
          {HELP.map((item) => (
            <li key={item.title} className="grid gap-2 py-6 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <h3 className="display text-2xl">{item.title}</h3>
              <div>
                <p className="text-sm leading-6 text-muted">{item.text}</p>
                <p className="mt-2 flex flex-wrap items-center gap-3">
                  <Link to={item.to} className="text-sm font-semibold text-primary hover:underline">{item.action}</Link>
                  {item.needs && !isCatalogEnabled(item.needs) && <Badge tone="warning">Not open yet</Badge>}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex justify-center">
          <PillLink to="/features" light>All features</PillLink>
        </div>
      </PageSection>
    </>
  )
}
