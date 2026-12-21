import { Link } from 'react-router-dom'
import ThemeToggle from '../theme/ThemeToggle.jsx'
import { useTheme } from '../../context/ThemeContext.jsx'

export default function AuthShell({
  children,
  title,
  subtitle,
  activeTab,
  admin = false,
}) {
  const { theme } = useTheme()

  return (
    <main className="auth-shell">
      <div className="auth-theme-control"><ThemeToggle /></div>
      <div className="auth-orb auth-orb-purple" aria-hidden="true" />
      <div className="auth-orb auth-orb-teal" aria-hidden="true" />
      <div className="auth-illustration" aria-hidden="true">
        <svg viewBox="0 0 80 54">
          <path d="m5 18 35-13 35 13-35 13L5 18Z" />
          <path d="M19 24v13c11 9 31 9 42 0V24M75 19v17" />
          <circle cx="75" cy="39" r="3" />
        </svg>
      </div>
      <div className="auth-layout">
        <Link className="auth-brand" to="/" aria-label="HAGE home">
          <span className="auth-brand-marks" aria-hidden="true">
            <img src={theme === 'dark' ? '/hagedark.svg' : '/logo.svg'} alt="" />
          </span>
          <span>DISCOVER YOUR FUTURE</span>
        </Link>

        <section className="auth-panel" aria-label="Authentication">
          <div className={`auth-card${admin ? ' auth-card-admin' : ''}`}>
            {admin && (
              <div className="portal-badge">
                <span className="portal-badge-dot" />
                HAGE ADMIN PORTAL
              </div>
            )}

            <header className="auth-heading">
              <span className="heading-accent" />
              <h2>{title}</h2>
              <p>{subtitle}</p>
            </header>

            {activeTab ? (
              <nav className="auth-tabs" aria-label="Authentication pages">
                <Link
                  className={`auth-tab${activeTab === 'login' ? ' active' : ''}`}
                  to="/login"
                >
                  Login
                </Link>
                <Link
                  className={`auth-tab${activeTab === 'signup' ? ' active' : ''}`}
                  to="/signup"
                >
                  Sign Up
                </Link>
              </nav>
            ) : !admin ? (
              <div className="auth-card-topline">
                <Link to="/login" className="back-link">
                  <span aria-hidden="true">←</span> Back to sign in
                </Link>
                <span className="secure-label">
                  <span aria-hidden="true">✦</span> Secure access
                </span>
              </div>
            ) : null}

            {children}
            {!activeTab && (
              <footer className="auth-card-footer">
                <span className="footer-lock" aria-hidden="true">⌑</span>
                Your information is protected and secure
              </footer>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
