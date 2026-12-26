import { Link } from 'react-router-dom'
import Spinner from '../feedback/Spinner.jsx'
import Icon from './Icon.jsx'

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:brightness-110',
  secondary: 'border border-line bg-raised text-ink hover:border-primary',
  ghost: 'text-muted hover:bg-card hover:text-ink',
  dark: 'pill-dark hover:brightness-125',
  danger: 'border border-line bg-raised text-danger hover:border-danger',
  solidDanger: 'bg-danger text-page hover:brightness-110',
}

const SIZES = {
  sm: 'min-h-8 px-3 py-1.5 text-[13px]',
  md: 'min-h-10 px-4 py-2 text-sm',
  lg: 'min-h-12 px-6 py-3 text-base',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  to,
  state,
  type = 'button',
  className = '',
  ...rest
}) {
  const classes = [
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.97]',
    'disabled:cursor-not-allowed disabled:opacity-55',
    VARIANTS[variant],
    SIZES[size],
    className,
  ].join(' ')

  const content = (
    <>
      {loading ? <Spinner size={15} /> : icon && <Icon name={icon} size={size === 'sm' ? 15 : 17} />}
      {children}
    </>
  )

  if (to) {
    return (
      <Link to={to} state={state} className={classes} {...rest}>
        {content}
      </Link>
    )
  }

  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  )
}
