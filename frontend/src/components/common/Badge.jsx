import { humanize } from '../../utils/format.js'

const TONES = {
  neutral: 'border-line text-muted',
  success: 'border-accent/40 text-accent-ink',
  info: 'border-primary/40 text-primary',
  warning: 'border-warning/40 text-warning',
  danger: 'border-danger/40 text-danger',
}

const STATUS_TONES = {
  ACTIVE: 'success',
  COMPLETED: 'success',
  ACCEPTED: 'success',
  GENERATED: 'info',
  VIEWED: 'neutral',
  IN_PROGRESS: 'warning',
  INACTIVE: 'neutral',
  SUSPENDED: 'warning',
  REJECTED: 'danger',
  DELETED: 'danger',
}

export default function Badge({ children, tone = 'neutral' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  )
}

export function StatusBadge({ status }) {
  if (!status) return null
  return <Badge tone={STATUS_TONES[status] || 'neutral'}>{humanize(status)}</Badge>
}
