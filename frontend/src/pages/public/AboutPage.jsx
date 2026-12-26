import Artwork from '../../components/art/Artwork.jsx'
import { PageEnd, PageIntro, PageSection, PillLink } from '../../components/layout/PageParts.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useStartLink } from '../../hooks/useStartLink.js'

const PURPOSE = [
  {
    title: 'Know yourself',
    art: 'assessment',
    text: 'An assessment asks about your interests, skills, study strengths, personality and the kind of career you want.',
  },
  {
    title: 'Know your options',
    art: 'library',
    text: 'Universities, their departments, their faculties and the careers they lead to are kept in one place.',
  },
  {
    title: 'Decide for yourself',
    art: 'journey',
    text: 'HAGE explains why a faculty may suit you. It advises. It does not choose for you.',
  },
]

/* The same order the records are linked in the system. */
const CATALOG = [
  { title: 'University', text: 'Where it is, its website and contacts, and its ranking in Somaliland when one is recorded.' },
  { title: 'Department', text: 'A part of one university that groups related fields of study.' },
  { title: 'Faculty', text: 'What you would study. It belongs to one department.' },
  { title: 'Career path', text: 'Work a faculty can lead to, with the skills and duties that come with it.' },
]

const ROLES = [
  {
    title: 'Students',
    access: 'Their own account',
    can: [
      'Take the assessment and keep the results',
      'Get AI recommendations, compare and save faculties',
      'Ask the AI for guidance and chat with it',
      'Edit nothing that belongs to the catalog or to other students',
    ],
  },
  {
    title: 'Administrators',
    access: 'Full access',
    can: [
      'Manage universities, departments, faculties and career paths',
      'Write the assessment questions',
      'Manage the career advisor directory',
      'View, suspend or remove student accounts',
    ],
  },
]

export default function AboutPage() {
  useDocumentTitle('About HAGE')
  const start = useStartLink()

  return (
    <>
      <PageIntro label="About HAGE" title="What is HAGE?" art="campus">
        HAGE is a university and faculty guidance platform for students in Somaliland. It helps you choose what to study
        with more than guesswork or what happens to be popular.
      </PageIntro>

      <PageSection name="Purpose" title="Its purpose" className="max-w-5xl">
        <p className="mx-auto mt-5 max-w-xl text-center leading-7 text-muted">
          Your choice of faculty shapes years of study and often the work that follows. HAGE exists so that you make it
          knowing more about yourself and about what is on offer.
        </p>
        <ul className="mt-10 grid gap-5 text-center sm:grid-cols-3">
          {PURPOSE.map((item) => (
            <li key={item.title} className="lift rounded-3xl border border-line bg-card p-6">
              <div className="stage mx-auto mb-4 max-w-[14rem]">
                <Artwork name={item.art} />
              </div>
              <h3 className="display text-2xl">{item.title}</h3>
              <p className="mt-3 text-sm leading-6 text-muted">{item.text}</p>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageSection name="What is inside" title="How HAGE is organised">
        <ol className="mt-4 flex flex-col items-center text-center">
          {CATALOG.map((item) => (
            <li key={item.title} className="flex flex-col items-center">
              <span className="my-4 h-10 border-l border-dashed border-muted/50" aria-hidden="true" />
              <h3 className="pill-light rounded-full px-5 py-2 text-sm font-semibold">{item.title}</h3>
              <p className="mt-3 max-w-sm text-sm leading-6 text-muted">{item.text}</p>
            </li>
          ))}
        </ol>
      </PageSection>

      <PageSection name="Access" title="Who can do what">
        <p className="mx-auto mt-5 max-w-xl text-center leading-7 text-muted">
          HAGE has two kinds of account, and each signs in on its own page.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {ROLES.map((role) => (
            <div key={role.title} className="rounded-3xl border border-line bg-card p-6">
              <h3 className="display text-2xl">{role.title}</h3>
              <p className="mono-label mt-1">{role.access}</p>
              <ul className="mt-5 space-y-3 text-sm leading-6">
                {role.can.map((line) => (
                  <li key={line} className="border-t border-line pt-3">{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </PageSection>

      <PageEnd title="See how a student uses it">
        <PillLink to="/how-it-works">How it works</PillLink>
        <PillLink to={start.to} light>{start.label}</PillLink>
      </PageEnd>
    </>
  )
}
