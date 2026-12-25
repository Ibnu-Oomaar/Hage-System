import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { initialsOf, nameOf } from '../../utils/person.js'
import Icon from '../common/Icon.jsx'
import VerifiedTick from '../common/VerifiedTick.jsx'

export function Avatar({ user, className = 'size-10 text-sm' }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-on-primary ${className}`} aria-hidden="true">
      {initialsOf(user)}
    </span>
  )
}

/** The profile pill at the top right, with the account page and sign out behind it. */
export default function ProfileMenu({ user, role, accountTo, onSignOut, signingOut }) {
  const { pathname } = useLocation()
  const [openedAt, setOpenedAt] = useState(null)
  const open = openedAt === pathname
  const box = useRef(null)
  const button = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => !box.current.contains(event.target) && setOpenedAt(null)
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setOpenedAt(null)
      button.current.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={box} className="relative min-w-0">
      <button
        ref={button}
        type="button"
        className="flex h-14 min-w-0 items-center gap-2.5 rounded-full bg-card p-2 sm:pr-4"
        aria-label={`Account menu for ${nameOf(user) || 'your account'}`}
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpenedAt(open ? null : pathname)}
      >
        <Avatar user={user} />
        <span className="hidden min-w-0 max-w-44 text-left leading-tight sm:block">
          <span className="flex items-center gap-1">
            <span className="truncate text-sm font-semibold">{nameOf(user) || 'Signed in'}</span>
            <VerifiedTick show={user?.isEmailVerified} size={15} />
          </span>
          <span className="block truncate text-xs text-muted">{user?.email}</span>
        </span>
        <Icon name="chevron" size={16} className="hidden shrink-0 text-muted sm:block" />
      </button>

      {open && (
        <div id="account-menu" className="absolute right-0 top-full z-40 mt-2 w-64 rounded-3xl border border-line bg-raised p-2 shadow-xl">
          <div className="px-3 py-2">
            <p className="flex items-center gap-1 text-sm font-semibold">
              <span className="truncate">{nameOf(user)}</span>
              <VerifiedTick show={user?.isEmailVerified} />
            </p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
            <p className="mt-1 text-xs text-muted">{role}</p>
          </div>
          <Link to={accountTo} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium hover:bg-shell">
            <Icon name="user" size={16} />
            My account
          </Link>
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium hover:bg-shell"
            disabled={signingOut}
            onClick={onSignOut}
          >
            <Icon name="logout" size={16} />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      )}
    </div>
  )
}
