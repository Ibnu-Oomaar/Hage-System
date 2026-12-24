import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { COMPARE_LIMIT, toggleComparison } from '../../redux/user/facultyComparisonSlice.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import { fetchSavedIds, removeSavedFaculty, saveFaculty } from '../../redux/user/savedFacultySlice.js'
import { selectUserSession } from '../../redux/user/userSelectors.js'
import Button from '../common/Button.jsx'

/** Save and compare buttons for one faculty. Visitors are sent to sign in. */
export default function FacultyActions({ facultyId, size = 'sm', showSave = true }) {
  const dispatch = useDispatch()
  const signedIn = useSelector(selectUserSession) === 'authenticated'
  const saved = useSelector((state) => Boolean(state.savedFaculty.ids[facultyId]))
  const pending = useSelector((state) => Boolean(state.savedFaculty.pending[facultyId]))
  const compared = useSelector((state) => state.comparison.selected.faculties)
  const inComparison = compared.includes(facultyId)
  const full = compared.length >= COMPARE_LIMIT && !inComparison

  useEffect(() => {
    if (signedIn) dispatch(fetchSavedIds())
  }, [dispatch, signedIn])

  if (!signedIn) {
    return (
      <Button to="/login" state={{ from: { pathname: `/faculties/${facultyId}` } }} variant="secondary" size={size} icon="bookmark">
        Sign in to save or compare
      </Button>
    )
  }

  async function toggleSaved() {
    try {
      await dispatch(saved ? removeSavedFaculty(facultyId) : saveFaculty(facultyId)).unwrap()
      dispatch(notify(saved ? 'Removed from saved faculties.' : 'Faculty saved.'))
    } catch (error) {
      if (error?.message) dispatch(notify(error.message, 'error'))
    }
  }

  return (
    <>
      {showSave && (
        <Button variant="secondary" size={size} loading={pending} onClick={toggleSaved} aria-pressed={saved} icon={saved ? 'check' : 'bookmark'}>
          {saved ? 'Saved' : 'Save'}
        </Button>
      )}
      <Button
        variant="secondary"
        size={size}
        icon={inComparison ? 'check' : 'compare'}
        aria-pressed={inComparison}
        disabled={full}
        title={full ? `You can compare up to ${COMPARE_LIMIT} at a time.` : undefined}
        onClick={() => dispatch(toggleComparison({ mode: 'faculties', id: facultyId }))}
      >
        {inComparison ? 'Added to compare' : 'Compare'}
      </Button>
    </>
  )
}
