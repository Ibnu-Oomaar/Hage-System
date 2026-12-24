import Button from './Button.jsx'

export default function Pagination({ pagination, onChange, noun = 'records' }) {
  const { page, totalPages, total } = pagination
  if (totalPages <= 1) return null

  return (
    <nav className="mt-5 flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
      <p className="text-sm text-muted">
        Page {page} of {totalPages} ({total} {noun})
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  )
}
