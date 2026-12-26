import { Link } from 'react-router-dom'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { JOURNEY } from '../../constants/journey.js'
import Artwork from '../art/Artwork.jsx'
import Badge from '../common/Badge.jsx'
import Reveal from '../common/Reveal.jsx'
import { PageSection, PillLink } from '../layout/PageParts.jsx'

const SERVICES = [
  {
    title: 'AI-powered career guidance',
    art: 'guidance',
    text: 'HAGE analyzes what you write about your interests and strengths, then offers guidance grounded in your own answers.',
  },
  {
    title: 'Personalized recommendations',
    art: 'campus',
    text: 'Explore faculty recommendations connected to your assessment profile and real options available in HAGE.',
  },
  {
    title: 'University and faculty comparison',
    art: 'compare',
    text: 'Compare available universities and faculties to see how the options differ as you consider your next step.',
  },
  {
    title: 'Career advisor connection',
    art: 'advisors',
    text: 'Continue the conversation with a career advisor who can help you think through questions software cannot answer.',
  },
]

const HELP = [
  {
    title: 'AI guidance',
    art: 'guidance',
    text: 'Describe your interests and strengths in your own words and get faculty suggestions with reasons. It is advice to check, not a decision.',
    to: '/guidance',
    action: 'Open AI guidance',
  },
  {
    title: 'Faculty comparison',
    art: 'compare',
    text: 'Put two to four faculties side by side, then ask the AI to explain how they differ.',
    to: '/compare',
    action: 'Compare faculties',
  },
  {
    title: 'Career advisors',
    art: 'advisors',
    text: 'Reach a person who can answer the questions software cannot.',
    to: '/career-advisors',
    action: 'See career advisors',
    needs: 'careerAdvisors',
  },
]

export default function HomeSections() {
  return (
    <>
      <PageSection name="Student assessment and self-discovery" title="Start by understanding yourself" className="max-w-5xl">
        <div className="mt-8 grid items-center gap-8 text-left lg:grid-cols-2">
          <div className="stage mx-auto w-full max-w-lg">
            <Artwork name="assessment" title="A student reflecting on interests, strengths, values, and preferences" />
          </div>
          <div>
            <p className="mono-label">Student assessment and self-discovery</p>
            <h3 className="display mt-3 text-2xl sm:text-3xl">Make space to reflect on what fits you.</h3>
            <p className="mt-4 leading-7 text-muted">
              HAGE’s written assessment helps you describe your interests, academic strengths, personal values, and the
              learning and working environments you prefer. Your own responses give the guidance a clearer starting point.
            </p>
          </div>
        </div>
      </PageSection>

      <PageSection name="Guidance and recommendations" title="Bring your answers into focus" className="max-w-6xl">
        <p className="mx-auto mt-5 max-w-3xl text-center leading-7 text-muted">
          HAGE helps you move from self-discovery to a considered academic or career pathway, using your answers and options recorded in the platform.
        </p>
        <ul className="mt-8 grid gap-5 text-left sm:grid-cols-2">
          {SERVICES.map((item, index) => (
            <Reveal as="li" key={item.title} delay={index * 90} className="grid">
              <article className="lift flex flex-col rounded-3xl border border-line bg-card p-6">
                <div className="stage mx-auto mb-4 w-full max-w-[17rem]">
                  <Artwork name={item.art} title={item.title} />
                </div>
                <h3 className="display text-2xl">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted">{item.text}</p>
              </article>
            </Reveal>
          ))}
        </ul>
      </PageSection>

      <PageSection name="How HAGE works" title="How HAGE works" className="max-w-5xl">
        <div className="stage mx-auto mt-6 max-w-lg">
          <Artwork name="journey" />
        </div>
        <ol className="stagger mt-6 flex flex-wrap justify-center gap-2">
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

      <PageSection name="Help deciding" title="Help with deciding" className="max-w-6xl">
        <ul className="mt-10 grid gap-5 text-left md:grid-cols-3">
          {HELP.map((item, index) => (
            <Reveal as="li" key={item.title} delay={index * 110} className="grid">
              <article className="lift flex flex-col rounded-3xl border border-line bg-card p-6">
                <div className="stage mx-auto mb-4 w-full max-w-[17rem]">
                  <Artwork name={item.art} />
                </div>
                <h3 className="display text-2xl">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted">{item.text}</p>
                <p className="mt-auto flex flex-wrap items-center gap-3 pt-4">
                  <Link to={item.to} className="text-sm font-semibold text-primary hover:underline">{item.action}</Link>
                  {item.needs && !isCatalogEnabled(item.needs) && <Badge tone="warning">Not open yet</Badge>}
                </p>
              </article>
            </Reveal>
          ))}
        </ul>
        <div className="mt-8 flex justify-center">
          <PillLink to="/features" light>All features</PillLink>
        </div>
      </PageSection>
    </>
  )
}
