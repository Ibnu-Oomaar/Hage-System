import { Suspense } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Outlet, useNavigate } from 'react-router-dom'
import { LoadingBlock } from '../components/feedback/Spinner.jsx'
import AppShell from '../components/navigation/AppShell.jsx'
import { notify } from '../redux/shared/notificationSlice.js'
import { userLogout } from '../redux/user/userAuthSlice.js'
import { selectUserProfile, selectUserRequestStatus } from '../redux/user/userSelectors.js'
import { setSessionHint } from '../utils/sessionHint.js'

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

const PROMO = {
  title: 'Not sure where to start?',
  text: 'Tell HAGE your interests and strengths and get faculty suggestions.',
  to: '/guidance',
  action: 'Open AI guidance',
}

export default function UserLayout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const profile = useSelector(selectUserProfile)
  const signingOut = useSelector(selectUserRequestStatus('userLogout')) === 'pending'

  async function signOut() {
    try {
      await dispatch(userLogout()).unwrap()
      setSessionHint('user', false)
      navigate('/login', { replace: true })
    } catch (error) {
      dispatch(notify(error.message || 'Could not sign out. Please try again.', 'error'))
    }
  }

  return (
    <AppShell
      groups={GROUPS}
      homeTo="/dashboard"
      accountTo="/profile"
      role="Student, own account"
      promo={PROMO}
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
