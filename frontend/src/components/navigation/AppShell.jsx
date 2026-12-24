import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { formatDate } from '../../utils/format.js'
import BrandLogo from '../common/BrandLogo.jsx'
import Button from '../common/Button.jsx'
import Icon from '../common/Icon.jsx'
import QuickSearch from './QuickSearch.jsx'
import ThemeSelector from './ThemeSelector.jsx'

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-card text-ink [&>svg]:text-primary' : 'text-muted hover:bg-card hover:text-ink'
  }`

const nameOf = (user) => [user?.firstName, user?.lastName].filter(Boolean).join(' ')
const initialsOf = (user) => `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase() || '?'

function UserChip({ user, role, to, onClick }) {
  return (
    <Link to={to} className="flex min-w-0 items-center gap-2.5 rounded-full" onClick={onClick}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-sm font-semibold" aria-hidden="true">
        {initialsOf(user)}
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-semibold">{nameOf(user) || 'Signed in'}</span>
        <span className="block text-xs text-muted">{role}</span>
      </span>
    </Link>
  )
}

function Sidebar({ groups, homeTo, promo, onSignOut, signingOut, onNavigate, children }) {
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <Link to={homeTo} aria-label="HAGE home" className="w-fit px-1" onClick={onNavigate}>
        <BrandLogo height={52} />
      </Link>

      <nav aria-label="Section" className="flex-1 space-y-4">
        {groups.map((group) => (
          <div key={group.label || 'main'}>
            {group.label && <p className="mb-1 px-3 text-xs font-medium text-muted">{group.label}</p>}
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className={linkClass} onClick={onNavigate}>
                    <Icon name={item.icon} />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {promo && (
        <div className="shrink-0 rounded-2xl border border-line p-4">
          <p className="text-sm font-semibold">{promo.title}</p>
          <p className="mt-1 text-xs leading-5 text-muted">{promo.text}</p>
          <Button to={promo.to} size="sm" className="mt-3 w-full !rounded-full" onClick={onNavigate}>
            {promo.action}
          </Button>
        </div>
      )}

      {children}

      <Button variant="ghost" size="sm" icon="logout" className="shrink-0 !justify-start" loading={signingOut} onClick={onSignOut}>
        Sign out
      </Button>
    </div>
  )
}

function Drawer({ onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      className="on-frame m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-frame p-0"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // A click whose target is the dialog itself landed on the backdrop.
      onClick={(event) => event.target === ref.current && onClose()}
    >
      <div className="relative h-full">
        <button
          type="button"
          className="absolute right-3 top-3 z-10 rounded-lg p-2 text-muted hover:text-ink"
          onClick={onClose}
          aria-label="Close menu"
        >
          <Icon name="close" />
        </button>
        {children}
      </div>
    </dialog>
  )
}

/**
 * The signed-in layout: a dark frame holding the sidebar and top bar around a
 * light, rounded content panel. On narrow screens the sidebar becomes a drawer.
 */
export default function AppShell({ children, user, role, accountTo, searchScopes, ...sidebar }) {
  const { pathname } = useLocation()
  const [openedAt, setOpenedAt] = useState(null)
  const open = openedAt === pathname
  const pages = sidebar.groups.flatMap((group) => group.items)
  const close = () => setOpenedAt(null)
  const [today] = useState(() => formatDate(new Date()))

  return (
    <div className="min-h-screen bg-frame lg:pl-60">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary">
        Skip to content
      </a>

      <aside className="on-frame fixed inset-y-0 left-0 hidden w-60 bg-frame lg:block">
        <Sidebar {...sidebar} />
      </aside>

      <header className="on-frame sticky top-0 z-30 flex h-[4.5rem] items-center gap-3 bg-frame px-4 lg:pl-3 lg:pr-6">
        <Link to={sidebar.homeTo} aria-label="HAGE home" className="shrink-0 lg:hidden">
          <BrandLogo height={40} />
        </Link>
        <div className="flex min-w-0 flex-1 items-center">
          <div className="hidden w-full md:flex">
            <QuickSearch pages={pages} scopes={searchScopes} />
          </div>
        </div>
        <p className="hidden items-center gap-2 rounded-full border border-line px-4 py-2 text-xs text-muted xl:flex">
          <Icon name="calendar" size={15} />
          {today}
        </p>
        <div className="hidden sm:block">
          <ThemeSelector />
        </div>
        <div className="hidden lg:block">
          <UserChip user={user} role={role} to={accountTo} />
        </div>
        <button
          type="button"
          className="rounded-lg border border-line p-2 lg:hidden"
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpenedAt(pathname)}
        >
          <Icon name="menu" />
        </button>
      </header>

      {open && (
        <Drawer onClose={close}>
          <Sidebar {...sidebar} onNavigate={close}>
            <div className="shrink-0 space-y-3 border-t border-line pt-3">
              <UserChip user={user} role={role} to={accountTo} onClick={close} />
              <ThemeSelector showLabels />
            </div>
          </Sidebar>
        </Drawer>
      )}

      <div className="px-2 pb-2 lg:pl-0 lg:pr-3 lg:pb-3">
        <main id="main" className="app-panel min-h-[calc(100vh-5.25rem)] rounded-3xl border border-line px-4 py-6 sm:px-6">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  )
}
