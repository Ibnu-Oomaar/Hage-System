import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import Artwork from '../art/Artwork.jsx'
import BrandLogo from '../common/BrandLogo.jsx'
import Icon from '../common/Icon.jsx'
import ThemeSelector from '../navigation/ThemeSelector.jsx'

const SIDES = {
  student: {
    art: 'campus',
    title: 'Choose what to study with more than guesswork.',
    points: ['Take an assessment about your interests and skills', 'Get faculty suggestions with reasons', 'Compare your choices side by side'],
  },
  account: {
    art: 'secure',
    title: 'Your account, kept yours.',
    points: ['Codes are sent to your Gmail address', 'Passwords need at least 8 characters', 'HAGE never asks for your password by email'],
  },
  admin: {
    art: 'advisors',
    title: 'The people and places behind every suggestion.',
    points: ['Manage universities, departments and faculties', 'Write the assessment questions', 'Look after student accounts and advisors'],
  },
}

export default function AuthShell({
  children,
  title,
  subtitle,
  activeTab,
  admin = false,
  side = admin ? 'admin' : activeTab ? 'student' : 'account',
}) {
  useDocumentTitle(title)
  const panel = SIDES[side]

  return (
    <main className="auth-shell">
      <aside className="auth-side banner">
        <Link className="w-fit" to="/" aria-label="HAGE home">
          <BrandLogo height={52} />
        </Link>
        <div className="stage mx-auto w-full max-w-lg" aria-hidden="true">
          <Artwork name={panel.art} />
        </div>
        <div>
          <p className="display text-3xl xl:text-4xl">{panel.title}</p>
          <ul className="stagger mt-6 space-y-3">
            {panel.points.map((point) => (
              <li key={point} className="flex items-center gap-3 text-sm">
                <span className="chip flex size-6 shrink-0 items-center justify-center rounded-full">
                  <Icon name="check" size={14} />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="auth-main" aria-label="Authentication">
        <div className="auth-topbar">
          <Link className="lg:hidden" to="/" aria-label="HAGE home">
            <BrandLogo height={44} />
          </Link>
          <div className="ml-auto">
            <ThemeSelector />
          </div>
        </div>

        <div className={`auth-card rise${admin ? ' auth-card-admin' : ''}`}>
          {admin && (
            <div className="portal-badge">
              <span className="portal-badge-dot" />
              HAGE ADMIN PORTAL
            </div>
          )}

          <header className="auth-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </header>

          {activeTab ? (
            <nav className="auth-tabs" aria-label="Authentication pages">
              <Link className={`auth-tab${activeTab === 'login' ? ' active' : ''}`} to="/login">
                Login
              </Link>
              <Link className={`auth-tab${activeTab === 'register' ? ' active' : ''}`} to="/register">
                Sign Up
              </Link>
            </nav>
          ) : !admin ? (
            <div className="auth-card-topline">
              <Link to="/login" className="back-link">
                <span aria-hidden="true">←</span> Back to sign in
              </Link>
            </div>
          ) : null}

          {children}
        </div>
      </section>
    </main>
  )
}
