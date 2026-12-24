import { Link } from 'react-router-dom'
import Icon from '../common/Icon.jsx'

/** A titled block of the dashboard grid. */
export default function Panel({ icon, title, to, action, children, className = '' }) {
  return (
    <section className={`flex min-w-0 flex-col rounded-2xl border border-line bg-card p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-base font-semibold">
          <Icon name={icon} />
          {title}
        </h2>
        {action}
        {to && (
          <Link to={to} className="text-sm font-semibold hover:text-primary">
            View all
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}
