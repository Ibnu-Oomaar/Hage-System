import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FacultyCard } from '../../components/catalog/Cards.jsx'
import FacultyActions from '../../components/catalog/FacultyActions.jsx'
import Badge, { StatusBadge } from '../../components/common/Badge.jsx'
import Button from '../../components/common/Button.jsx'
import Card, { CardTitle } from '../../components/common/Card.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import RichText from '../../components/common/RichText.jsx'
import ConfirmDialog from '../../components/feedback/ConfirmDialog.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { ErrorState } from '../../components/feedback/States.jsx'
import { useCareerPaths } from '../../hooks/useCareerPaths.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import {
  deleteRecommendation,
  fetchRecommendation,
  setRecommendationStatus,
} from '../../redux/user/recommendationSlice.js'
import { formatDateTime } from '../../utils/format.js'

const BASED_ON = [
  ['interests', 'Interests'],
  ['skills', 'Skills'],
  ['academicStrengths', 'Study strengths'],
  ['careerPreferences', 'Career preferences'],
]

export default function RecommendationDetailsPage() {
  useDocumentTitle('Recommendation')
  const { recommendationId } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { current, currentStatus, currentError } = useSelector((state) => state.recommendation)
  const compareCount = useSelector((state) => state.comparison.selected.faculties.length)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState('')
  const ready = currentStatus === 'succeeded' && current?._id === recommendationId
  const unseen = ready && current.status === 'GENERATED'
  const careers = useCareerPaths(ready ? current.recommendedFaculties.filter((entry) => entry.faculty).map((entry) => entry.faculty._id) : [])

  const load = useCallback(() => {
    dispatch(fetchRecommendation(recommendationId))
  }, [dispatch, recommendationId])
  useEffect(load, [load])

  useEffect(() => {
    if (unseen) dispatch(setRecommendationStatus({ id: recommendationId, status: 'VIEWED' }))
  }, [dispatch, recommendationId, unseen])

  async function mark(status) {
    setSaving(status)
    try {
      await dispatch(setRecommendationStatus({ id: recommendationId, status })).unwrap()
      dispatch(notify(status === 'ACCEPTED' ? 'Marked as useful to you.' : 'Marked as not for you.'))
    } catch (error) {
      dispatch(notify(error.message, 'error'))
    }
    setSaving('')
  }

  async function remove() {
    try {
      await dispatch(deleteRecommendation(recommendationId)).unwrap()
      dispatch(notify('Recommendation deleted.'))
      navigate('/recommendations', { replace: true })
    } catch (error) {
      dispatch(notify(error.message, 'error'))
      setConfirming(false)
    }
  }

  if (currentStatus === 'failed') {
    return <ErrorState error={currentError} onRetry={load} actions={<Button to="/recommendations">All recommendations</Button>} />
  }
  if (!ready) return <LoadingBlock />

  const faculties = current.recommendedFaculties.filter((entry) => entry.faculty)

  return (
    <>
      <PageHeader
        title="Your recommendation"
        description={`Created ${formatDateTime(current.createdAt)}`}
        actions={<StatusBadge status={current.status} />}
      />

      <Card className="mb-6">
        <CardTitle>Why HAGE suggests these</CardTitle>
        {current.aiExplanation ? (
          <RichText>{current.aiExplanation}</RichText>
        ) : (
          <p className="text-sm text-muted">No written explanation was produced.</p>
        )}
        <dl className="mt-4 space-y-2 border-t border-line pt-4">
          {BASED_ON.filter(([key]) => current.basedOn?.[key]?.length).map(([key, label]) => (
            <div key={key} className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
              <dt className="w-36 shrink-0 text-muted">{label}</dt>
              <dd>{[...new Set(current.basedOn[key])].join(', ')}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted">
          AI advice can be wrong. The match figure counts words your answers share with each faculty description; it
          is not a chance of admission or success.
        </p>
      </Card>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Suggested faculties</h2>
        {compareCount > 1 && (
          <Link to="/compare" className="text-sm font-semibold text-primary hover:underline">
            Compare {compareCount} selected
          </Link>
        )}
      </div>
      {faculties.length === 0 ? (
        <p className="text-sm text-muted">No faculty matched this assessment.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {faculties.map((entry) => (
            <li key={entry.faculty._id} className="flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <Badge tone="success">{entry.matchPercentage}% keyword match</Badge>
              </div>
              <div className="grid flex-1">
                <FacultyCard faculty={entry.faculty}>
                  <FacultyActions facultyId={entry.faculty._id} />
                </FacultyCard>
              </div>
              {entry.reason && <p className="px-1 text-sm leading-6 text-muted">{entry.reason}</p>}
              {careers[entry.faculty._id]?.length > 0 && (
                <p className="px-1 text-sm leading-6">
                  <span className="text-muted">Career paths: </span>
                  {careers[entry.faculty._id].map((path) => path.title).join(', ')}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      <Card className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm font-medium">Was this recommendation useful to you?</p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={current.status === 'ACCEPTED' ? 'primary' : 'secondary'}
            icon="check"
            aria-pressed={current.status === 'ACCEPTED'}
            loading={saving === 'ACCEPTED'}
            onClick={() => mark('ACCEPTED')}
          >
            Yes, it fits
          </Button>
          <Button
            variant={current.status === 'REJECTED' ? 'primary' : 'secondary'}
            icon="close"
            aria-pressed={current.status === 'REJECTED'}
            loading={saving === 'REJECTED'}
            onClick={() => mark('REJECTED')}
          >
            Not for me
          </Button>
          <Button variant="danger" icon="trash" onClick={() => setConfirming(true)}>
            Delete
          </Button>
        </div>
      </Card>

      {confirming && (
        <ConfirmDialog
          title="Delete this recommendation?"
          confirmLabel="Delete recommendation"
          destructive
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        >
          It will be removed from your history. Your assessment results are kept.
        </ConfirmDialog>
      )}
    </>
  )
}
