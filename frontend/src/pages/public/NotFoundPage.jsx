import Artwork from '../../components/art/Artwork.jsx'
import Button from '../../components/common/Button.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export default function NotFoundPage() {
  useDocumentTitle('Page not found')

  return (
    <div className="mx-auto max-w-md px-4 py-12 text-center">
      <div className="stage mx-auto mb-6 max-w-sm">
        <Artwork name="lost" />
      </div>
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-3 text-sm leading-6 text-muted">The address may be mistyped, or the page may have moved.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Button to="/">Go to the home page</Button>
        <Button to="/faculties" variant="secondary">Browse faculties</Button>
      </div>
    </div>
  )
}
