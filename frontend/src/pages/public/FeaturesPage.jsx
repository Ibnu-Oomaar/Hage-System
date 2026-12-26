import { Link } from 'react-router-dom'
import Artwork from '../../components/art/Artwork.jsx'
import Reveal from '../../components/common/Reveal.jsx'
import Badge from '../../components/common/Badge.jsx'
import { PageEnd, PageIntro, PillLink } from '../../components/layout/PageParts.jsx'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useStartLink } from '../../hooks/useStartLink.js'

/* `closed` marks a feature the server cannot yet serve to students. */
const FEATURES = [
  {
    title: 'AI Guidance',
    art: 'guidance',
    text: 'Ask for help in your own words and get an answer from an AI model.',
    points: [
      'List your interests and strengths to get faculty suggestions from the faculties in HAGE, or an analysis of your profile.',
      'Chat with the AI about studying and careers. Your conversations are saved so you can rename, continue or delete them.',
      'Treat every answer as advice to check, not as a decision.',
    ],
    links: [
      { to: '/guidance', label: 'Open AI guidance' },
      { to: '/chat', label: 'Open AI chat' },
    ],
    closed: () => false,
  },
  {
    title: 'Assessment',
    art: 'assessment',
    text: 'A guided reflection on your RIASEC interests, academic strengths, personal values, and learning and working preferences.',
    points: [
      'Scores all six RIASEC dimensions and saves your results for every assessment section.',
      'AI analyzes all of your answers before recommending faculties that exist in the HAGE database.',
      'Compare actual Somaliland universities offering the recommended faculty and make the final selection yourself.',
    ],
    links: [{ to: '/assessment', label: 'Go to assessment' }],
    closed: () => false,
  },
  {
    title: 'Faculty Comparison',
    art: 'compare',
    text: 'See your options next to each other instead of one at a time.',
    points: [
      'Choose two to four faculties from the ones you saved or were recommended.',
      'Read their department, university, city, ranking and description side by side.',
      'Ask the AI to explain the differences. Departments and universities can be compared the same way.',
    ],
    links: [{ to: '/compare', label: 'Compare faculties' }],
    closed: () => !isCatalogEnabled('faculties'),
  },
  {
    title: 'Career Advisors',
    art: 'advisors',
    text: 'People you can contact when a question needs more than software.',
    points: [
      'Each advisor has a name, areas of specialization, qualifications, years of experience and languages.',
      'Contact them by email, or by phone when a number is listed.',
      'The directory is kept by HAGE administrators.',
    ],
    links: [{ to: '/career-advisors', label: 'Find an advisor' }],
    closed: () => !isCatalogEnabled('careerAdvisors'),
  },
]

export default function FeaturesPage() {
  useDocumentTitle('Features')
  const start = useStartLink()

  return (
    <>
      <PageIntro label="Features" title="Four tools for one decision" art="library">
        Each one answers a different question: what suits you, what your answers point to, how your choices differ, and
        who you can ask. All of them need a student account.
      </PageIntro>

      <div className="mx-auto mt-16 max-w-6xl space-y-8 px-4">
        {FEATURES.map((feature, index) => (
          <Reveal
            as="section"
            key={feature.title}
            data-section={feature.title}
            className="grid items-center gap-6 overflow-hidden rounded-[2rem] border border-line bg-card p-6 sm:p-10 lg:grid-cols-2 lg:gap-12"
          >
            <div className={`stage mx-auto w-full max-w-md ${index % 2 ? 'lg:order-2' : ''}`}>
              <Artwork name={feature.art} />
            </div>
            <div>
              <h2 className="display text-3xl sm:text-4xl">{feature.title}</h2>
              {feature.closed() && (
                <div className="mt-3">
                  <Badge tone="warning">Not open yet</Badge>
                </div>
              )}
              <p className="mt-4 leading-7">{feature.text}</p>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-muted">
                {feature.points.map((point) => (
                  <li key={point} className="flex gap-3">
                    <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
              <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                {feature.links.map((link) => (
                  <Link key={link.to} to={link.to} className="text-sm font-semibold text-primary hover:underline">
                    {link.label}
                  </Link>
                ))}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <PageEnd title="Try them with your own answers">
        <PillLink to={start.to}>{start.label}</PillLink>
        <PillLink to="/faq" light>Read the FAQ</PillLink>
      </PageEnd>
    </>
  )
}
