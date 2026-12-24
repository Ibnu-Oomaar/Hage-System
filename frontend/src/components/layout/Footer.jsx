import { Link } from 'react-router-dom'
import { SITE_PAGES } from '../../constants/sitePages.js'
import BrandLogo from '../common/BrandLogo.jsx'

const MORE_LINKS = [
  ['/departments', 'Departments'],
  ['/faculties', 'Faculties'],
  ['/login', 'Sign in'],
  ['/register', 'Create account'],
  ['/admin/login', 'Administrator sign in'],
]

const YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-line px-4 pb-24 pt-12 text-center">
      <BrandLogo variant="lockup" height={104} />
      <p className="mono-label mt-2">University and faculty guidance in Somaliland</p>
      <nav aria-label="Footer" className="mx-auto mt-8 max-w-3xl">
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {SITE_PAGES.map((page) => (
            <li key={page.to}>
              <Link to={page.to} className="text-sm font-medium hover:text-primary">
                {page.label}
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2">
          {MORE_LINKS.map(([to, label]) => (
            <li key={to}>
              <Link to={to} className="text-sm text-muted hover:text-primary">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-8 text-xs text-muted">
        © {YEAR} HAGE. AI guidance supports your decision; it does not make it for you.
      </p>
    </footer>
  )
}
