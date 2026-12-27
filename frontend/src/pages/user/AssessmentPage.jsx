import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { StatusBadge } from '../../components/common/Badge.jsx'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import ConfirmDialog from '../../components/feedback/ConfirmDialog.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { EmptyState, ErrorState } from '../../components/feedback/States.jsx'
import { FilterSelect } from '../../components/forms/Fields.jsx'
import { ASSESSMENT_STATUSES, PAGE_SIZE } from '../../constants/options.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import { deleteAssessment, fetchAssessments, startAssessment } from '../../redux/user/assessmentSlice.js'
import { formatDateTime, plural } from '../../utils/format.js'

export default function AssessmentPage() {
  useDocumentTitle('Assessment')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { items, pagination, listStatus, listError, startStatus } = useSelector((state) => state.assessment)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const page = Number(params.get('page')) || 1
  const status = params.get('status') || ''

  const load = useCallback(() => {
    dispatch(fetchAssessments({ page, limit: PAGE_SIZE, status }))
  }, [dispatch, page, status])

  useEffect(load, [load])

  async function start() {
    try {
      const started = await dispatch(startAssessment()).unwrap()
      if (!started.assessmentResult?._id) throw new Error('HAGE did not return the new assessment attempt. Please refresh and try again.')
      navigate(`/assessment/${encodeURIComponent(started.assessmentResult._id)}`)
    } catch (error) {
      const skippedDuplicate = error?.name === 'ConditionError'
        || error?.message?.startsWith('Aborted due to condition callback')
      if (!skippedDuplicate && error?.message) dispatch(notify(error.message, 'error'))
    }
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      await dispatch(deleteAssessment(toDelete._id)).unwrap()
      dispatch(notify('Assessment attempt deleted.'))
      setToDelete(null)
      await load()
    } catch (error) {
      if (error?.message) dispatch(notify(error.message, 'error'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Assessment"
        art="assessment"
        description="Explore your interests, academic strengths, personal values, and learning and working preferences."
        actions={
          <Button icon="plus" loading={startStatus === 'loading'} onClick={start}>
            Start a new assessment
          </Button>
        }
      />

      <div className="mb-4 flex justify-end">
        <FilterSelect
          label="Filter by status"
          allLabel="All statuses"
          value={status}
          options={ASSESSMENT_STATUSES}
          onChange={(value) => setParams(value ? { status: value } : {})}
        />
      </div>

      {listStatus === 'failed' ? (
        <ErrorState error={listError} onRetry={load} />
      ) : listStatus !== 'succeeded' ? (
        <LoadingBlock />
      ) : items.length === 0 ? (
        <EmptyState
          art="assessment"
          title={status ? 'No assessments with this status' : 'No assessments yet'}
        >
          Start one when you have about ten quiet minutes.
        </EmptyState>
      ) : (
        <>
          <ul className="space-y-3">
            {items.map((item) => {
              const done = item.status === 'COMPLETED'
              return (
                <li key={item._id}>
                  <Card className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-muted">{item.assessmentTitle || 'Assessment'}</p>
                      <p className="font-semibold">
                        Attempt {item._id.slice(-6)} · started {formatDateTime(item.createdAt)}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                        <StatusBadge status={item.status} />
                        {plural(item.answers?.length || 0, 'answer')}
                        {done && ` saved, score ${item.totalScore} · completed ${formatDateTime(item.completedAt)}`}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        to={item.assessmentSlug
                          ? `/assessment/${item.assessmentSlug}${item.resultSlug ? `/${item.resultSlug}` : ''}`
                          : '/assessment'}
                        variant={done ? 'secondary' : 'primary'}
                        size="sm"
                      >
                        {done ? 'View attempt' : 'Continue'}
                      </Button>
                      <Button variant="danger" size="sm" icon="trash" onClick={() => setToDelete(item)}>
                        Delete
                      </Button>
                    </div>
                  </Card>
                </li>
              )
            })}
          </ul>
          <Pagination
            pagination={pagination}
            noun="assessments"
            onChange={(next) => setParams({ ...(status && { status }), page: String(next) })}
          />
        </>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete this assessment attempt?"
          confirmLabel="Delete attempt"
          destructive
          loading={deleting}
          onConfirm={confirmDelete}
          onClose={() => !deleting && setToDelete(null)}
        >
          This removes only attempt {toDelete._id.slice(-6)} and recommendations linked to it. Shared assessment questions and all other attempts remain.
        </ConfirmDialog>
      )}
    </>
  )
}
