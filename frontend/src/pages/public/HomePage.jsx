import { Link } from 'react-router-dom'
import DotStream from '../../components/common/DotStream.jsx'
import { PageEnd, PageSection, PillLink } from '../../components/layout/PageParts.jsx'
import { JOURNEY } from '../../constants/journey.js'
import { SITE_PAGES } from '../../constants/sitePages.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useStartLink } from '../../hooks/useStartLink.js'

const HEADLINE = 'display text-[clamp(2.25rem,6vw,4.25rem)]'

export default function HomePage() {
  useDocumentTitle()
  const start = useStartLink()

  return (
    <div className="text-center">
      <section data-section="Where you are" className="flex min-h-svh flex-col items-center justify-between gap-3 px-4 pb-20 pt-24 sm:pb-8">
        <div className="flex flex-col items-center">
          <p className="mono-label">For students in Somaliland</p>
          <h1 className={`${HEADLINE} mt-3 max-w-[18ch]`}>Your Future Starts With the Right Choice.</h1>
          <p className="mono-label mt-4">
            <strong className="font-medium text-ink">{JOURNEY.length}</strong> steps from question to decision
          </p>
        </div>
        <DotStream className="h-[36svh] max-h-96 min-h-52 w-full max-w-md" />
        <div className="flex flex-col items-center">
          <p className="mono-label">
            <strong className="font-medium text-accent-ink">1</strong> choice, and it stays yours
          </p>
          <p className={`${HEADLINE} mt-2 text-muted`}>Your faculty</p>
          <p className="mono-label mt-2">Where your next years go</p>
        </div>
      </section>

      <section data-section="What HAGE is" className="mx-auto max-w-3xl px-4 py-20">
        <p className="mono-label">What HAGE is</p>
        <h2 className="display mt-4 text-3xl sm:text-5xl">Guidance for choosing a university and a faculty.</h2>
        <p className="mx-auto mt-6 max-w-xl leading-7 text-muted">
          HAGE brings universities, departments and faculties together with an assessment, AI guidance and career
          advisors. It helps you compare what fits you. The decision is still yours to make, ideally after talking it
          over with people who know you.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <PillLink to={start.to}>{start.label}</PillLink>
          <PillLink to="/about" light>About HAGE</PillLink>
        </div>
      </section>

      <PageSection name="Find your way" title="Find your way">
        <ul className="mt-8 divide-y divide-line border-y border-line text-left">
          {SITE_PAGES.filter((page) => page.to !== '/').map((page) => (
            <li key={page.to}>
              <Link to={page.to} className="group flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-x-6">
                <span className="display text-2xl group-hover:text-primary">{page.label}</span>
                <span className="text-sm leading-6 text-muted">{page.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageEnd title="Start with what you already know about yourself">
        <PillLink to={start.to}>{start.label}</PillLink>
        {!start.signedIn && <PillLink to="/login" light>Sign in</PillLink>}
      </PageEnd>
    </div>
  )
}
