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
  const page = Number(params.get('page')) || 1
  const status = params.get('status') || ''

  const load = useCallback(() => {
    dispatch(fetchAssessments({ page, limit: PAGE_SIZE, status }))
  }, [dispatch, page, status])

  useEffect(load, [load])

  async function start() {
    try {
      const assessment = await dispatch(startAssessment()).unwrap()
      navigate(`/assessment/${assessment.assessmentSlug}/${assessment.assessmentResult.resultSlug}`)
    } catch (error) {
      if (error?.message) dispatch(notify(error.message, 'error'))
    }
  }

  async function confirmDelete() {
    try {
      await dispatch(deleteAssessment(toDelete._id)).unwrap()
      dispatch(notify('Assessment deleted.'))
      load()
    } catch (error) {
      dispatch(notify(error.message, 'error'))
    }
    setToDelete(null)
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
                      <p className="font-semibold">Started {formatDateTime(item.createdAt)}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                        <StatusBadge status={item.status} />
                        {plural(item.answers?.length || 0, 'answer')}
                        {done && ` saved, score ${item.totalScore}`}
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
                        {done ? 'View results' : 'Continue'}
                      </Button>
                      {!done && (
                        <Button variant="danger" size="sm" icon="trash" onClick={() => setToDelete(item)}>
                          Delete
                        </Button>
                      )}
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
          title="Delete this assessment?"
          confirmLabel="Delete assessment"
          destructive
          onConfirm={confirmDelete}
          onClose={() => setToDelete(null)}
        >
          The answers you saved for the assessment started {formatDateTime(toDelete.createdAt)} will be lost.
        </ConfirmDialog>
      )}
    </>
  )
}
