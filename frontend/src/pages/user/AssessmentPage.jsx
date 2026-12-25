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
import { Alert, EmptyState, ErrorState } from '../../components/feedback/States.jsx'
import { FilterSelect } from '../../components/forms/Fields.jsx'
import { isCatalogEnabled } from '../../constants/catalog.js'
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
  const canAnswer = isCatalogEnabled('assessmentQuestions')
  const page = Number(params.get('page')) || 1
  const status = params.get('status') || ''

  const load = useCallback(() => {
    dispatch(fetchAssessments({ page, limit: PAGE_SIZE, status }))
  }, [dispatch, page, status])

  useEffect(load, [load])

  async function start() {
    try {
      const assessment = await dispatch(startAssessment()).unwrap()
      navigate(`/assessment/${assessment._id}`)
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
        description="Questions about your interests, skills, study strengths, personality and career preferences."
        actions={canAnswer && (
          <Button icon="plus" loading={startStatus === 'loading'} onClick={start}>
            Start a new assessment
          </Button>
        )}
      />

      {!canAnswer && (
        <Alert tone="warning" className="mb-5">
          The assessment questions are not open to students yet, so a new assessment cannot be answered here. You can
          still view earlier results below, or ask for quick suggestions under AI guidance.
        </Alert>
      )}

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
          icon="checklist"
          title={status ? 'No assessments with this status' : 'No assessments yet'}
          actions={!canAnswer && <Button to="/guidance">Open AI guidance</Button>}
        >
          {canAnswer ? 'Start one when you have about ten quiet minutes.' : 'Your results will appear here.'}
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
                      <Button to={`/assessment/${item._id}`} variant={done ? 'secondary' : 'primary'} size="sm">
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
