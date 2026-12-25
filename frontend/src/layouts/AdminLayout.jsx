import { Suspense } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Outlet, useNavigate } from 'react-router-dom'
import { LoadingBlock } from '../components/feedback/Spinner.jsx'
import AppShell from '../components/navigation/AppShell.jsx'
import { adminLogout } from '../redux/admin/adminAuthSlice.js'
import { selectAdminProfile, selectAdminRequestStatus } from '../redux/admin/adminSelectors.js'
import { notify } from '../redux/shared/notificationSlice.js'
import { setSessionHint } from '../utils/sessionHint.js'

const GROUPS = [
  { items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: 'home' }] },
  {
    label: 'Catalog',
    items: [
      { to: '/admin/universities', label: 'Universities', icon: 'building' },
      { to: '/admin/departments', label: 'Departments', icon: 'layers' },
      { to: '/admin/faculties', label: 'Faculties', icon: 'book' },
      { to: '/admin/career-paths', label: 'Career paths', icon: 'briefcase' },
    ],
  },
  {
    label: 'Guidance',
    items: [
      { to: '/admin/assessment-questions', label: 'Assessment questions', icon: 'checklist' },
      { to: '/admin/advisors', label: 'Career advisors', icon: 'users' },
    ],
  },
  {
    label: 'Insights',
    items: [{ to: '/admin/reports', label: 'Reports', icon: 'trend' }],
  },
  {
    label: 'People',
    items: [
      { to: '/admin/users', label: 'Students', icon: 'user' },
      { to: '/admin/account', label: 'My account', icon: 'info' },
    ],
  },
]

const SEARCH_SCOPES = [
  { to: '/admin/users', label: 'students' },
  { to: '/admin/universities', label: 'universities' },
  { to: '/admin/departments', label: 'departments' },
  { to: '/admin/faculties', label: 'faculties' },
  { to: '/admin/career-paths', label: 'career paths' },
]

const PROMO = {
  title: 'Keep the catalog current',
  text: 'Recommendations are only as good as the faculty descriptions.',
  to: '/admin/faculties',
  action: 'Review faculties',
}

export default function AdminLayout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const profile = useSelector(selectAdminProfile)
  const signingOut = useSelector(selectAdminRequestStatus('adminLogout')) === 'pending'

  async function signOut() {
    try {
      await dispatch(adminLogout()).unwrap()
      setSessionHint('admin', false)
      navigate('/admin/login', { replace: true })
    } catch (error) {
      dispatch(notify(error.message || 'Could not sign out. Please try again.', 'error'))
    }
  }

  return (
    <AppShell
      groups={GROUPS}
      homeTo="/admin/dashboard"
      accountTo="/admin/account"
      role="Admin, full access"
      promo={PROMO}
      searchScopes={SEARCH_SCOPES}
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
