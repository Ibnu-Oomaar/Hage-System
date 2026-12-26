import { PageEnd, PageIntro, PageSection, PillLink } from '../../components/layout/PageParts.jsx'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

const universitiesAnswer = isCatalogEnabled('universities')
  ? 'Open the Universities page. You can search the list and open a university to see its departments and faculties.'
  : 'The university list is not published to visitors yet. Faculties recommended to you still show which university they belong to.'

const GROUPS = [
  {
    title: 'Your account',
    items: [
      ['Who is HAGE for?', 'Students in Somaliland who are choosing a university and a faculty.'],
      [
        'How do I create an account?',
        'Register with your first and last name, a Gmail address and a password of at least 8 characters. HAGE emails you a 6-digit code to confirm the address. Where the Google button is shown, you can sign in with Google instead.',
      ],
      ['Can I use an email that is not Gmail?', 'No. HAGE accepts Gmail addresses only.'],
      [
        'I forgot my password. What do I do?',
        'Choose “Forgot password?” on the sign-in page. HAGE emails you a 6-digit reset code, which expires after 10 minutes.',
      ],
    ],
  },
  {
    title: 'Assessment and AI',
    items: [
      [
        'What does the assessment ask about?',
        'Your six RIASEC interests, academic subjects in which you feel strongest, personal values, and preferred learning and working environments.',
      ],
      [
        'How are faculties recommended to me?',
        'After you complete all four question sections, AI analyzes your complete answers and scores, then recommends only faculties in HAGE’s database and explains the fit. HAGE lists actual Somaliland universities offering the recommended faculty so you can compare them and choose.',
      ],
      [
        'Does the AI decide what I should study?',
        'No. It gives suggestions and reasons. It can be incomplete or wrong, so check important facts with the university.',
      ],
      [
        'Which AI does HAGE use?',
        'Google’s Gemini. The answers and messages you send for guidance are processed by it, so do not include private information you would not want to share.',
      ],
      [
        'Is what I do saved?',
        'Assessments, recommendations, saved faculties and chat conversations are saved to your account. The quick answers on the AI guidance page are not saved.',
      ],
      ['How many faculties can I compare?', 'Between two and four at a time.'],
    ],
  },
  {
    title: 'Universities and advisors',
    items: [
      ['Where can I see the universities?', universitiesAnswer],
      [
        'Who adds the universities and faculties?',
        'HAGE administrators. Students can read and compare the information but cannot change it.',
      ],
      [
        'Can I talk to a person?',
        isCatalogEnabled('careerAdvisors')
          ? 'Yes. The Career advisors page lists people you can email or call.'
          : 'HAGE keeps a directory of career advisors, but it is not open to students yet.',
      ],
    ],
  },
]

export default function FaqPage() {
  useDocumentTitle('FAQ')

  return (
    <>
      <PageIntro label="FAQ" title="Common questions" art="questions">
        Short answers about accounts, the assessment, the AI and the information on HAGE.
      </PageIntro>

      {GROUPS.map((group) => (
        <PageSection key={group.title} name={group.title} title={group.title}>
          <div className="mt-8 border-t border-line">
            {group.items.map(([question, answer]) => (
              <details key={question} className="group border-b border-line">
                <summary className="flex list-none items-center justify-between gap-4 py-4 text-left font-medium [&::-webkit-details-marker]:hidden">
                  {question}
                  <span className="text-2xl font-light leading-none text-primary group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="pb-5 pr-8 text-sm leading-6 text-muted">{answer}</p>
              </details>
            ))}
          </div>
        </PageSection>
      ))}

      <PageEnd title="Still have a question?">
        <PillLink to="/contact">Contact us</PillLink>
        <PillLink to="/how-it-works" light>How it works</PillLink>
      </PageEnd>
    </>
  )
}
