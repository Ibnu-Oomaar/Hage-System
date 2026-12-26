import { Link } from 'react-router-dom'
import Artwork from '../../components/art/Artwork.jsx'
import Reveal from '../../components/common/Reveal.jsx'
import Badge from '../../components/common/Badge.jsx'
import { PageEnd, PageIntro, PageSection, PillLink } from '../../components/layout/PageParts.jsx'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { JOURNEY } from '../../constants/journey.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useStartLink } from '../../hooks/useStartLink.js'

export default function HowItWorksPage() {
  useDocumentTitle('How it works')
  const start = useStartLink()

  return (
    <div className="text-center">
      <PageIntro label="How It Works" title="How a student uses HAGE" art="journey">
        {JOURNEY.length} steps take you from not knowing what to study to a decision you understand. You can go back to
        any step.
      </PageIntro>

      <PageSection name="Before you start" title="First, make your account">
        <p className="mx-auto mt-5 max-w-xl leading-7 text-muted">
          Register with your name, a Gmail address and a password of at least 8 characters, then enter the 6-digit code
          HAGE emails to you. Where the Google button is shown, you can sign in with Google instead.
        </p>
      </PageSection>

      <PageSection name="The path" title="Then follow the path" className="max-w-5xl">
        <ol className="timeline mt-12 space-y-16 md:space-y-10">
          {JOURNEY.map((step, index) => {
            const closed = step.needs && !isCatalogEnabled(step.needs)
            const flipped = index % 2 === 1
            return (
              <li key={step.title} className="grid items-center gap-6 md:grid-cols-2 md:gap-14">
                <Reveal from={flipped ? 'right' : 'left'} className={`stage mx-auto w-full max-w-sm ${flipped ? 'md:order-2' : ''}`}>
                  <Artwork name={step.art} />
                </Reveal>
                <Reveal delay={120} className={`md:text-left ${flipped ? 'md:order-1' : ''}`}>
                  <span className="step-mark mono-label">Step {index + 1}</span>
                  <h3 className="display mt-4 text-3xl sm:text-4xl">{step.title}</h3>
                  <p className="mx-auto mt-4 max-w-md leading-7 text-muted md:mx-0">{step.text}</p>
                  <p className="mt-4 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                    <Link to={step.to} className="text-sm font-semibold text-primary hover:underline">
                      {step.action}
                    </Link>
                    {closed && <Badge tone="warning">Not open yet</Badge>}
                  </p>
                </Reveal>
              </li>
            )
          })}
        </ol>
      </PageSection>

      <PageSection name="About the AI" title="About the AI">
        <p className="mx-auto mt-5 max-w-xl leading-7 text-muted">
          Guidance is written by an AI model from what you tell it. It can be incomplete or wrong. Check important facts,
          such as entry requirements and fees, with the university before you act on them.
        </p>
      </PageSection>

      <PageEnd title="Ready for the first step?">
        <PillLink to={start.to}>{start.label}</PillLink>
        <PillLink to="/features" light>See the features</PillLink>
      </PageEnd>
    </div>
  )
}
