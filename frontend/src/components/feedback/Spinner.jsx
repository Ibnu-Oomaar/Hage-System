export default function Spinner({ size = 20, className = '' }) {
  return (
    <span
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  )
}

export function LoadingBlock({ label = 'Loading…', className = '' }) {
  return (
    <div className={`flex min-h-40 items-center justify-center gap-3 text-sm text-muted ${className}`} role="status">
      <Spinner />
      {label}
    </div>
  )
}
