import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { FacultyCard } from '../../components/catalog/Cards.jsx'
import FacultyActions from '../../components/catalog/FacultyActions.jsx'
import Button from '../../components/common/Button.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import ConfirmDialog from '../../components/feedback/ConfirmDialog.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { EmptyState, ErrorState } from '../../components/feedback/States.jsx'
import { CARD_PAGE_SIZE } from '../../constants/options.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import { fetchSavedFaculties, removeSavedFaculty } from '../../redux/user/savedFacultySlice.js'
import { formatDate } from '../../utils/format.js'

export default function SavedFacultiesPage() {
  useDocumentTitle('Saved faculties')
  const dispatch = useDispatch()
  const [params, setParams] = useSearchParams()
  const { items, pagination, listStatus, listError, pending } = useSelector((state) => state.savedFaculty)
  const compareCount = useSelector((state) => state.comparison.selected.faculties.length)
  const [toRemove, setToRemove] = useState(null)
  const page = Number(params.get('page')) || 1

  const load = useCallback(() => {
    dispatch(fetchSavedFaculties({ page, limit: CARD_PAGE_SIZE }))
  }, [dispatch, page])
  useEffect(load, [load])

  async function remove() {
    try {
      await dispatch(removeSavedFaculty(toRemove._id)).unwrap()
      dispatch(notify('Removed from saved faculties.'))
      // Refill the page, or step back when this was its last item.
      if (items.length === 1 && page > 1) setParams({ page: String(page - 1) })
      else load()
    } catch (error) {
      dispatch(notify(error.message, 'error'))
    }
    setToRemove(null)
  }

  const saved = items.filter((item) => item.faculty)

  return (
    <>
      <PageHeader
        title="Saved faculties"
        art="library"
        description="Your shortlist."
        actions={
          <Button to="/compare" variant="secondary" icon="compare">
            {compareCount > 1 ? `Compare ${compareCount} selected` : 'Compare'}
          </Button>
        }
      />

      {listStatus === 'failed' ? (
        <ErrorState error={listError} onRetry={load} />
      ) : listStatus !== 'succeeded' ? (
        <LoadingBlock />
      ) : saved.length === 0 ? (
        <EmptyState art="library" title="Nothing saved yet" actions={<Button to="/recommendations">See recommendations</Button>}>
          Choose Save on any faculty to keep it here.
        </EmptyState>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2">
            {saved.map((item) => (
              <li key={item._id} className="grid">
                <FacultyCard faculty={item.faculty}>
                  <FacultyActions facultyId={item.faculty._id} showSave={false} />
                  <Button variant="danger" size="sm" icon="trash" loading={pending[item.faculty._id]} onClick={() => setToRemove(item.faculty)}>
                    Remove
                  </Button>
                  <span className="ml-auto self-center text-xs text-muted">Saved {formatDate(item.createdAt)}</span>
                </FacultyCard>
              </li>
            ))}
          </ul>
          <Pagination pagination={pagination} noun="faculties" onChange={(next) => setParams({ page: String(next) })} />
        </>
      )}

      {toRemove && (
        <ConfirmDialog
          title="Remove from saved faculties?"
          confirmLabel="Remove faculty"
          destructive
          onConfirm={remove}
          onClose={() => setToRemove(null)}
        >
          {toRemove.name} will leave your shortlist. You can save it again later.
        </ConfirmDialog>
      )}
    </>
  )
}
