import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import BrandLogo from '../common/BrandLogo.jsx'
import Icon from '../common/Icon.jsx'
import VerifiedTick from '../common/VerifiedTick.jsx'
import { nameOf } from '../../utils/person.js'
import ProfileMenu, { Avatar } from './ProfileMenu.jsx'
import QuickSearch from './QuickSearch.jsx'
import ThemeSelector from './ThemeSelector.jsx'
import { usePageEnter } from '../../hooks/usePageEnter.js'

const roundButton = 'flex size-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-shell hover:text-ink'

const tabClass = ({ isActive }) =>
  `block whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-ink text-page' : 'text-muted hover:text-ink'
  }`

const railClass = ({ isActive }) =>
  `flex size-11 items-center justify-center rounded-full transition-colors ${
    isActive ? 'bg-ink text-page' : 'text-muted hover:bg-shell hover:text-ink'
  }`

const drawerClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium ${
    isActive ? 'bg-ink text-page' : 'text-muted hover:text-ink'
  }`

/* The floating pills down the left side: theme, sections, then help and sign out. */
function Rail({ items, helpTo, onSignOut, signingOut }) {
  return (
    <aside className="sticky top-4 hidden max-h-[calc(100vh-2rem)] shrink-0 flex-col items-center gap-4 self-start overflow-y-auto lg:flex">
      <ThemeSelector className="!flex-col !border-0 !p-1.5 [&_label]:size-9 [&_label]:justify-center [&_label]:!p-0" />
      <nav aria-label="Section" className="rounded-full bg-card p-1.5">
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} className={railClass} aria-label={item.label} title={item.label}>
                <Icon name={item.icon} />
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="rounded-full bg-card p-1.5">
        <Link to={helpTo} className={roundButton} aria-label="Help" title="Help">
          <Icon name="help" />
        </Link>
        <button type="button" className={roundButton} aria-label="Sign out" title="Sign out" disabled={signingOut} onClick={onSignOut}>
          <Icon name="logout" />
        </button>
      </div>
    </aside>
  )
}

/* The same destinations, with their names, for narrow screens. */
function Drawer({ groups, user, role, onSignOut, signingOut, onClose }) {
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
      className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-raised p-0 text-ink"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // A click whose target is the dialog itself landed on the backdrop.
      onClick={(event) => event.target === ref.current && onClose()}
    >
      <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-3">
          <BrandLogo height={40} />
          <button type="button" className={roundButton} onClick={onClose} aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <Avatar user={user} />
          <div className="min-w-0 leading-tight">
            <p className="flex items-center gap-1 text-sm font-semibold">
              <span className="truncate">{nameOf(user) || 'Signed in'}</span>
              <VerifiedTick show={user?.isEmailVerified} size={15} />
            </p>
            <p className="text-xs text-muted">{role}</p>
          </div>
        </div>

        <nav aria-label="Section" className="flex-1 space-y-4">
          {groups.map((group) => (
            <div key={group.label || 'main'}>
              {group.label && <p className="mb-1 px-4 text-xs text-muted">{group.label}</p>}
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink to={item.to} end={item.end} className={drawerClass} onClick={onClose}>
                      <Icon name={item.icon} />
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <ThemeSelector showLabels />
        <button
          type="button"
          className="flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium text-muted hover:text-ink"
          disabled={signingOut}
          onClick={onSignOut}
        >
          <Icon name="logout" />
          Sign out
        </button>
      </div>
    </dialog>
  )
}

function Search({ pages, scopes }) {
  const { pathname, search } = useLocation()
  const here = pathname + search
  const [openedAt, setOpenedAt] = useState(null)
  const open = openedAt === here
  const box = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => !box.current.contains(event.target) && setOpenedAt(null)
    const onKey = (event) => event.key === 'Escape' && setOpenedAt(null)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={box}>
      <button type="button" className={roundButton} aria-label="Search" aria-expanded={open} onClick={() => setOpenedAt(open ? null : here)}>
        <Icon name="search" />
      </button>
      {open && (
        // Placed against the header, so it stays on screen at any width.
        <div className="absolute inset-x-0 top-full z-40 mt-2 flex justify-end">
          <div className="w-full max-w-md rounded-full bg-card shadow-xl">
            <QuickSearch pages={pages} scopes={scopes} autoFocus />
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * The signed-in layout: a rounded shell with the logo, section tabs and account
 * along the top, icon pills down the left and the page beside them.
 */
export default function AppShell({ children, user, role, accountTo, homeTo, helpTo, tabs, rail, groups, searchScopes, onSignOut, signingOut }) {
  const { pathname } = useLocation()
  const page = usePageEnter(pathname)
  const [openedAt, setOpenedAt] = useState(null)
  const menuOpen = openedAt === pathname
  const pages = groups.flatMap((group) => group.items)

  return (
    <div className="app-page min-h-screen p-2 sm:p-4">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary">
        Skip to content
      </a>

      <div className="app-shell mx-auto min-h-[calc(100vh-1rem)] max-w-[96rem] rounded-[2rem] border border-line p-3 sm:min-h-[calc(100vh-2rem)] sm:p-5">
        <header className="relative flex items-center justify-between gap-2 sm:gap-3">
          <Link to={homeTo} aria-label="HAGE home" className="flex h-14 shrink-0 items-center rounded-full bg-card px-3 sm:px-4">
            <BrandLogo height={40} />
          </Link>

          <nav aria-label="Main" className="hidden rounded-full bg-card p-1.5 xl:block">
            <ul className="flex gap-1">
              {tabs.map((tab) => (
                <li key={tab.to}>
                  <NavLink to={tab.to} end={tab.end} className={tabClass}>
                    {tab.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="flex h-14 shrink-0 items-center rounded-full bg-card px-1.5">
              <Search pages={pages} scopes={searchScopes} />
              <Link to={helpTo} className={`${roundButton} hidden sm:flex`} aria-label="About using HAGE" title="About using HAGE">
                <Icon name="info" />
              </Link>
            </div>
            <div className="hidden min-w-0 lg:block">
              <ProfileMenu user={user} role={role} accountTo={accountTo} onSignOut={onSignOut} signingOut={signingOut} />
            </div>
            <button
              type="button"
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-card lg:hidden"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setOpenedAt(pathname)}
            >
              <Icon name="menu" />
            </button>
          </div>
        </header>

        {menuOpen && (
          <Drawer
            groups={groups}
            user={user}
            role={role}
            onSignOut={onSignOut}
            signingOut={signingOut}
            onClose={() => setOpenedAt(null)}
          />
        )}

        <div className="mt-5 flex gap-5">
          <Rail items={rail} helpTo={helpTo} onSignOut={onSignOut} signingOut={signingOut} />
          <main id="main" ref={page} className="min-w-0 flex-1">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
