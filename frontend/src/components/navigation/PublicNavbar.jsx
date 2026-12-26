import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { SITE_PAGES } from '../../constants/sitePages.js'
import { usePagePosition } from '../../hooks/usePagePosition.js'
import { selectThemePreference, setThemePreference } from '../../redux/shared/themeSlice.js'
import { selectUserSession } from '../../redux/user/userSelectors.js'
import BrandLogo from '../common/BrandLogo.jsx'
import Icon from '../common/Icon.jsx'
import ThemeSelector from './ThemeSelector.jsx'

/* Pages that are reached from inside another page, named for the "Now" pill. */
const OTHER_PAGES = [
  { to: '/departments', label: 'Departments' },
  { to: '/faculties', label: 'Faculties' },
  { to: '/guidance', label: 'AI guidance' },
]

const THEMES = {
  system: { icon: 'monitor', next: 'light', label: 'System' },
  light: { icon: 'sun', next: 'dark', label: 'Light' },
  dark: { icon: 'moon', next: 'system', label: 'Dark' },
}

const pageName = (pathname) =>
  [...SITE_PAGES, ...OTHER_PAGES].find((link) => link.to !== '/' && pathname.startsWith(link.to))?.label ||
  (pathname === '/' ? 'Start' : 'HAGE')

function ProgressRing({ value }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="-rotate-90">
      <circle cx="11" cy="11" r="8" fill="none" stroke="var(--border-color)" strokeWidth="2" />
      <circle
        cx="11"
        cy="11"
        r="8"
        fill="none"
        stroke="var(--brand-teal)"
        strokeWidth="2"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - value}
      />
    </svg>
  )
}

const menuLink = ({ isActive }) =>
  `block rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-card text-ink' : 'text-muted hover:bg-card hover:text-ink'}`

/** Three floating pieces: the brand, a "where you are" pill with the menu, and the main action. */
export default function PublicNavbar() {
  const dispatch = useDispatch()
  const signedIn = useSelector(selectUserSession) === 'authenticated'
  const preference = useSelector(selectThemePreference)
  const { pathname } = useLocation()
  const { progress, section } = usePagePosition(pathname)
  // Remembering where the menu was opened closes it on any navigation.
  const [openedAt, setOpenedAt] = useState(null)
  const open = openedAt === pathname
  const menuRef = useRef(null)
  const theme = THEMES[preference] || THEMES.system
  const action = signedIn ? { to: '/dashboard', label: 'Dashboard' } : { to: '/register', label: 'Get started' }

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => event.key === 'Escape' && setOpenedAt(null)
    const onPointer = (event) => !menuRef.current?.contains(event.target) && setOpenedAt(null)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 grid grid-cols-[auto_1fr] items-start gap-3 p-3 sm:px-5 md:grid-cols-[1fr_auto_1fr]">
      <Link to="/" aria-label="HAGE home" className="pill-light pointer-events-auto flex h-12 w-fit items-center rounded-full px-3">
        <BrandLogo height={38} />
      </Link>

      <div ref={menuRef} className="pointer-events-auto relative justify-self-end md:justify-self-center">
        <div className="pill-dark on-frame flex h-12 items-center gap-2.5 rounded-full pl-3 pr-1.5 md:w-96">
          <span className="orb max-sm:hidden" aria-hidden="true" />
          <span className="mono-label max-md:hidden">Now</span>
          <span className="max-w-36 truncate text-sm max-[420px]:hidden">{section || pageName(pathname)}</span>
          <span className="ml-auto flex items-center gap-1">
            <button
              type="button"
              className="rounded-full p-2 text-muted hover:text-ink"
              aria-label={`Theme: ${theme.label}. Change theme`}
              title={`Theme: ${theme.label}`}
              onClick={() => dispatch(setThemePreference(theme.next))}
            >
              <Icon name={theme.icon} size={17} />
            </button>
            <ProgressRing value={progress} />
            <button
              type="button"
              className="ml-1 flex size-9 items-center justify-center rounded-full bg-card hover:brightness-125"
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpenedAt(open ? null : pathname)}
            >
              <Icon name={open ? 'close' : 'lines'} />
            </button>
          </span>
        </div>

        {open && (
          <div
            id="site-menu"
            className="pill-light absolute right-0 top-14 max-h-[calc(100dvh-5rem)] w-72 overflow-y-auto rounded-3xl p-3 md:left-0 md:w-full"
          >
            <nav aria-label="Main" className="grid gap-0.5 md:grid-cols-2">
              {SITE_PAGES.filter((link) => link.to !== '/universities').map((link) => (
                <NavLink key={link.to} to={link.to} end={link.to === '/'} className={menuLink} onClick={() => setOpenedAt(null)}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <ThemeSelector />
              <div className="flex gap-1">
                {!signedIn && (
                  <Link to="/login" className={menuLink({ isActive: false })} onClick={() => setOpenedAt(null)}>
                    Sign in
                  </Link>
                )}
                <Link to={action.to} className={menuLink({ isActive: true })} onClick={() => setOpenedAt(null)}>
                  {action.label}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      <Link
        to={action.to}
        className="pill-dark mono-label pointer-events-auto hidden h-12 items-center justify-self-end rounded-full px-6 !text-white hover:brightness-125 md:flex"
      >
        {action.label}
      </Link>
    </header>
  )
}
