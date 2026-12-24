import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import Button from '../common/Button.jsx'
import { LoadingBlock } from '../feedback/Spinner.jsx'
import { ErrorState, UnavailableState } from '../feedback/States.jsx'

/** Shared loading, missing and breadcrumb handling for public detail pages. */
export default function DetailFrame({
  listPath,
  listLabel,
  title,
  enabled,
  envName,
  unavailableText,
  status,
  error,
  onRetry,
  children,
}) {
  useDocumentTitle(title || listLabel)

  let body = children
  if (!enabled) {
    body = (
      <UnavailableState title="These details are not available yet" envName={envName}>
        {unavailableText}
      </UnavailableState>
    )
  } else if (status === 'failed') {
    const missing = error?.status === 404 || error?.status === 400
    body = (
      <ErrorState
        title={missing ? 'That page does not exist' : undefined}
        error={error}
        onRetry={missing ? undefined : onRetry}
        actions={<Button to={listPath}>All {listLabel.toLowerCase()}</Button>}
      />
    )
  } else if (status !== 'succeeded') {
    body = <LoadingBlock />
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm">
        <Link to={listPath} className="font-medium text-primary hover:underline">
          Back to {listLabel.toLowerCase()}
        </Link>
      </nav>
      {body}
    </div>
  )
}
