import { useSelector } from 'react-redux'
import { selectUserSession } from '../redux/user/userSelectors.js'

/** Where the main "get started" action leads: sign up, or back to the student's dashboard. */
export function useStartLink() {
  const signedIn = useSelector(selectUserSession) === 'authenticated'
  return {
    signedIn,
    to: signedIn ? '/dashboard' : '/register',
    label: signedIn ? 'Go to my dashboard' : 'Create your account',
  }
}
