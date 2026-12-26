import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import { TextAreaField, TextField } from '../../components/forms/Fields.jsx'
import { PageEnd, PageIntro, PageSection, PillLink } from '../../components/layout/PageParts.jsx'
import { CONTACT, hasContactDetails } from '../../constants/contact.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

const HELP = [
  { title: 'A question about what to study', text: 'Ask the AI, at any time.', to: '/chat', action: 'Open AI chat' },
  { title: 'You want to talk to a person', text: 'Career advisors answer what software cannot.', to: '/career-advisors', action: 'Career advisors' },
  { title: 'You cannot sign in', text: 'Get a code by email and set a new password.', to: '/forgot-password', action: 'Reset your password' },
  { title: 'You want to know how HAGE works', text: 'Accounts, the assessment and the AI are answered there.', to: '/faq', action: 'Read the FAQ' },
]

/* HAGE has no message inbox on its server, so the form hands the text to the visitor's own email app. */
function MessageForm() {
  const [message, setMessage] = useState({ name: '', subject: '', body: '' })
  const [opened, setOpened] = useState(false)
  const set = (field) => (event) => {
    setOpened(false)
    setMessage({ ...message, [field]: event.target.value })
  }

  function send(event) {
    event.preventDefault()
    const subject = message.subject.trim() || 'Question about HAGE'
    const body = `${message.body.trim()}\n\n${message.name.trim()}`
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setOpened(true)
  }

  return (
    <Card as="form" onSubmit={send} className="space-y-4 text-left sm:p-7">
      <div className="border-b border-line pb-4">
        <h3 className="text-lg font-semibold">Write to HAGE</h3>
        <p className="break-words text-sm leading-6 text-muted">Sent from your own email app to {CONTACT.email}.</p>
      </div>
      <TextField label="Your name" icon="user" required autoComplete="name" maxLength={80} value={message.name} onChange={set('name')} />
      <TextField label="Subject" icon="mail" maxLength={120} value={message.subject} onChange={set('subject')} />
      <TextAreaField label="Message" required rows={6} maxLength={1500} value={message.body} onChange={set('body')} />
      <Button type="submit" icon="send" className="w-full">Write the email</Button>
      {opened && (
        <p role="status" className="text-sm leading-6 text-muted">
          Your email app should open with the message filled in. It is sent only when you press send there.
        </p>
      )}
    </Card>
  )
}

function Details() {
  const rows = [
    ['Email', CONTACT.email, CONTACT.email && `mailto:${CONTACT.email}`],
    ['Phone', CONTACT.phone, CONTACT.phone && `tel:${CONTACT.phone.replace(/\s+/g, '')}`],
    ['Location', CONTACT.location, null],
  ].filter(([, value]) => value)

  return (
    <dl className="mt-8 flex flex-wrap justify-center gap-x-12 gap-y-6 text-center">
      {rows.map(([label, value, href]) => (
        <div key={label}>
          <dt className="mono-label">{label}</dt>
          <dd className="display mt-2 break-all text-2xl">
            {href ? <a href={href} className="hover:text-primary">{value}</a> : value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default function ContactPage() {
  useDocumentTitle('Contact us')

  return (
    <>
      <PageIntro label="Contact Us" title="Get in touch" art="contact">
        Questions, corrections to information about a university, or problems with your account.
      </PageIntro>

      <PageSection name="Reach HAGE" title={hasContactDetails ? 'Reach the HAGE team' : null} className="max-w-xl">
        {hasContactDetails ? (
          <>
            <Details />
            {CONTACT.email && (
              <div className="mt-10">
                <MessageForm />
              </div>
            )}
          </>
        ) : (
          <Card className="text-center">
            <p className="text-sm leading-6 text-muted">
              HAGE has not published an email address or phone number yet. The options below can help in the meantime.
            </p>
          </Card>
        )}
      </PageSection>

      <PageSection name="Other ways" title="Find the right help">
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {HELP.map((item) => (
            <li key={item.to} className="flex flex-wrap items-center justify-between gap-3 py-5">
              <div>
                <h3 className="font-medium">{item.title}</h3>
                <p className="text-sm leading-6 text-muted">{item.text}</p>
              </div>
              <Link to={item.to} className="text-sm font-semibold text-primary hover:underline">
                {item.action}
              </Link>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageEnd title="New to HAGE?">
        <PillLink to="/about">About HAGE</PillLink>
        <PillLink to="/how-it-works" light>How it works</PillLink>
      </PageEnd>
    </>
  )
}
