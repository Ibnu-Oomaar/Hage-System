import Artwork from '../art/Artwork.jsx'
import Button from '../common/Button.jsx'
import Icon from '../common/Icon.jsx'

function StateFrame({ icon, art, title, children, actions, tone = 'text-primary', role }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-5 py-10 text-center" role={role}>
      {art ? (
        <div className="stage mx-auto mb-4 max-w-[15rem]">
          <Artwork name={art} />
        </div>
      ) : (
        <span className={`mx-auto mb-3 flex size-11 items-center justify-center rounded-xl bg-card ${tone}`}>
          <Icon name={icon} size={21} />
        </span>
      )}
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <div className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-muted">{children}</div>}
      {actions && <div className="mt-5 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon = 'layers', art, title, children, actions }) {
  return (
    <StateFrame icon={icon} art={art} title={title} actions={actions}>
      {children}
    </StateFrame>
  )
}

export function ErrorState({ title = 'This could not be loaded', error, onRetry, actions }) {
  return (
    <StateFrame
      icon="info"
      tone="text-danger"
      role="alert"
      title={title}
      actions={
        <>
          {onRetry && (
            <Button variant="secondary" icon="refresh" onClick={onRetry}>
              Try again
            </Button>
          )}
          {actions}
        </>
      }
    >
      {error?.message || 'Please try again.'}
    </StateFrame>
  )
}

/** For screens whose data the backend does not serve yet. */
export function UnavailableState({ title, children, actions, envName, art }) {
  return (
    <StateFrame icon="info" art={art} title={title} actions={actions}>
      {children}
      {import.meta.env.DEV && envName && (
        <p className="mt-3 rounded-lg bg-card px-3 py-2 text-xs">
          Developer note: the backend has no student endpoint for this. After adding one, set{' '}
          <code className="break-all font-semibold">{envName}</code> in <code>frontend/.env</code>.
        </p>
      )}
    </StateFrame>
  )
}

export function Alert({ tone = 'info', children, className = '' }) {
  const tones = {
    info: 'border-primary/35 text-ink',
    success: 'border-accent/45 text-accent-ink',
    error: 'border-danger/45 text-danger',
    warning: 'border-warning/45 text-ink',
  }
  if (!children) return null
  return (
    <div
      className={`flex gap-2.5 rounded-xl border bg-card px-4 py-3 text-sm leading-6 ${tones[tone]} ${className}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon name={tone === 'success' ? 'check' : 'info'} className="mt-0.5" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
