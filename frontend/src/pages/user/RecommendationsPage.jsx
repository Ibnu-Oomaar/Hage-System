import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import { StatusBadge } from '../../components/common/Badge.jsx'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { EmptyState, ErrorState } from '../../components/feedback/States.jsx'
import { PAGE_SIZE } from '../../constants/options.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { fetchRecommendations } from '../../redux/user/recommendationSlice.js'
import { formatDateTime } from '../../utils/format.js'

export default function RecommendationsPage() {
  useDocumentTitle('Recommendations')
  const dispatch = useDispatch()
  const [params, setParams] = useSearchParams()
  const { items, pagination, listStatus, listError } = useSelector((state) => state.recommendation)
  const page = Number(params.get('page')) || 1

  const load = useCallback(() => {
    dispatch(fetchRecommendations({ page, limit: PAGE_SIZE }))
  }, [dispatch, page])
  useEffect(load, [load])

  return (
    <>
      <PageHeader
        title="Recommendations"
        art="journey"
        description="Faculties HAGE has suggested from your assessments."
        actions={<Button to="/assessment" variant="secondary" icon="checklist">Go to assessments</Button>}
      />

      {listStatus === 'failed' ? (
        <ErrorState error={listError} onRetry={load} />
      ) : listStatus !== 'succeeded' ? (
        <LoadingBlock />
      ) : items.length === 0 ? (
        <EmptyState art="journey" title="No recommendations yet" actions={<Button to="/assessment">Go to assessments</Button>}>
          Complete an assessment to receive faculty recommendations based on your full set of answers.
        </EmptyState>
      ) : (
        <>
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item._id}>
                <Card className="relative hover:border-primary">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">
                      <Link to={`/recommendations/${item._id}`} className="after:absolute after:inset-0">
                        Recommendation set {item._id.slice(-6)} · {formatDateTime(item.createdAt)}
                      </Link>
                    </h2>
                    <StatusBadge status={item.status} />
                  </div>
                  {item.assessmentResult && (
                    <p className="mt-1 text-xs text-muted">
                      Based on {item.assessmentResult.assessment?.title || 'assessment'} attempt {item.assessmentResult._id?.slice(-6)}
                      {' · started '}{formatDateTime(item.assessmentResult.createdAt)}
                    </p>
                  )}
                  {item.recommendedFaculties.length === 0 ? (
                    <p className="mt-2 text-sm text-muted">No suitable faculty was found in the active HAGE database.</p>
                  ) : (
                    <ul className="mt-3 space-y-1.5 text-sm">
                      {item.recommendedFaculties.map((entry, index) => (
                        <li key={entry.faculty?._id || index} className="flex justify-between gap-3">
                          <span className="min-w-0 truncate">{entry.faculty?.name || 'Faculty no longer available'}</span>
                          {typeof entry.matchPercentage === 'number' && (
                            <span className="shrink-0 text-muted">{entry.matchPercentage}% match</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </li>
            ))}
          </ul>
          <Pagination pagination={pagination} noun="recommendations" onChange={(next) => setParams({ page: String(next) })} />
        </>
      )}
    </>
  )
}
