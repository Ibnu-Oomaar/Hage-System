import { Link } from 'react-router-dom'
import Badge from '../../components/common/Badge.jsx'
import { PageEnd, PageIntro, PillLink } from '../../components/layout/PageParts.jsx'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useStartLink } from '../../hooks/useStartLink.js'

/* `closed` marks a feature the server cannot yet serve to students. */
const FEATURES = [
  {
    title: 'AI Guidance',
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
    text: 'A set of questions that turns what you know about yourself into something you can compare with faculties.',
    points: [
      'Covers interests, skills, academic strengths, personality and career preferences.',
      'Questions ask you to pick one answer, pick several, or write your own.',
      'When you finish you get a score for each area, and you can ask for recommended faculties with a match percentage and the reason for each.',
    ],
    links: [{ to: '/assessment', label: 'Go to assessment' }],
    closed: () => !isCatalogEnabled('assessmentQuestions'),
  },
  {
    title: 'Faculty Comparison',
    text: 'See your options next to each other instead of one at a time.',
    points: [
      'Choose two to four faculties from the ones you saved or were recommended.',
      'Read their department, university, city, ranking and description side by side.',
      'Ask the AI to explain the differences. Departments and universities can be compared the same way.',
    ],
    links: [{ to: '/compare', label: 'Compare faculties' }],
    closed: () => !isCatalogEnabled('assessmentQuestions') && !isCatalogEnabled('faculties'),
  },
  {
    title: 'Career Advisors',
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
      <PageIntro label="Features" title="Four tools for one decision">
        Each one answers a different question: what suits you, what your answers point to, how your choices differ, and
        who you can ask. All of them need a student account.
      </PageIntro>

      <div className="mx-auto mt-16 max-w-4xl px-4">
        {FEATURES.map((feature) => (
          <section
            key={feature.title}
            data-section={feature.title}
            className="grid gap-5 border-t border-line py-12 md:grid-cols-[17rem_1fr]"
          >
            <div>
              <h2 className="display text-3xl">{feature.title}</h2>
              {feature.closed() && (
                <div className="mt-3">
                  <Badge tone="warning">Not open yet</Badge>
                </div>
              )}
            </div>
            <div>
              <p className="leading-7">{feature.text}</p>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-muted">
                {feature.points.map((point) => (
                  <li key={point} className="flex gap-3">
                    <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
              <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                {feature.links.map((link) => (
                  <Link key={link.to} to={link.to} className="text-sm font-semibold text-primary hover:underline">
                    {link.label}
                  </Link>
                ))}
              </p>
            </div>
          </section>
        ))}
      </div>

      <PageEnd title="Try them with your own answers">
        <PillLink to={start.to}>{start.label}</PillLink>
        <PillLink to="/faq" light>Read the FAQ</PillLink>
      </PageEnd>
    </>
  )
}
