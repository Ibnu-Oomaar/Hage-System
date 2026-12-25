import { Suspense } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Outlet, useNavigate } from 'react-router-dom'
import { LoadingBlock } from '../components/feedback/Spinner.jsx'
import AppShell from '../components/navigation/AppShell.jsx'
import { notify } from '../redux/shared/notificationSlice.js'
import { userLogout } from '../redux/user/userAuthSlice.js'
import { selectUserProfile, selectUserRequestStatus } from '../redux/user/userSelectors.js'

const GROUPS = [
  {
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: 'home' },
      { to: '/assessment', label: 'Assessment', icon: 'checklist' },
      { to: '/recommendations', label: 'Recommendations', icon: 'spark' },
      { to: '/compare', label: 'Compare', icon: 'compare' },
      { to: '/saved-faculties', label: 'Saved faculties', icon: 'bookmark' },
      { to: '/career-advisors', label: 'Career advisors', icon: 'users' },
      { to: '/chat', label: 'AI chat', icon: 'chat' },
      { to: '/profile', label: 'Profile', icon: 'user' },
    ],
  },
  {
    label: 'Explore',
    items: [
      { to: '/universities', label: 'Universities', icon: 'building' },
      { to: '/faculties', label: 'Faculties', icon: 'book' },
      { to: '/guidance', label: 'AI guidance', icon: 'help' },
    ],
  },
]

const TABS = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/assessment', label: 'Assessment' },
  { to: '/recommendations', label: 'Recommendations' },
  { to: '/compare', label: 'Compare' },
  { to: '/saved-faculties', label: 'Saved' },
  { to: '/chat', label: 'AI chat' },
]

// The icon rail: the student's own sections, then the university list.
const RAIL = [
  ...GROUPS[0].items.filter((item) => item.to !== '/profile'),
  GROUPS[1].items[0],
]

export default function UserLayout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const profile = useSelector(selectUserProfile)
  const signingOut = useSelector(selectUserRequestStatus('userLogout')) === 'pending'

  async function signOut() {
    try {
      await dispatch(userLogout()).unwrap()
      navigate('/login', { replace: true })
    } catch (error) {
      dispatch(notify(error.message || 'Could not sign out. Please try again.', 'error'))
    }
  }

  return (
    <AppShell
      groups={GROUPS}
      tabs={TABS}
      rail={RAIL}
      helpTo="/faq"
      homeTo="/dashboard"
      accountTo="/profile"
      role="Student, own account"
      user={profile}
      onSignOut={signOut}
      signingOut={signingOut}
    >
      <Suspense fallback={<LoadingBlock />}>
        <Outlet />
      </Suspense>
    </AppShell>
  )
}
