import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { dismissNotification } from '../../redux/shared/notificationSlice.js'
import Icon from '../common/Icon.jsx'

function Toast({ item }) {
  const dispatch = useDispatch()

  useEffect(() => {
    const timer = window.setTimeout(() => dispatch(dismissNotification(item.id)), item.type === 'error' ? 8000 : 4500)
    return () => window.clearTimeout(timer)
  }, [dispatch, item.id, item.type])

  const error = item.type === 'error'
  return (
    <div
      className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-raised px-4 py-3 text-sm shadow-lg ${
        error ? 'border-danger/50' : 'border-accent/50'
      }`}
      role={error ? 'alert' : 'status'}
    >
      <Icon name={error ? 'info' : 'check'} className={`mt-0.5 ${error ? 'text-danger' : 'text-accent-ink'}`} />
      <p className="min-w-0 flex-1 leading-6">{item.message}</p>
      <button
        type="button"
        className="rounded p-1 text-muted hover:text-ink"
        onClick={() => dispatch(dismissNotification(item.id))}
        aria-label="Dismiss notification"
      >
        <Icon name="close" size={14} />
      </button>
    </div>
  )
}

export default function Toaster() {
  const items = useSelector((state) => state.notifications.items)
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-96">
      {items.map((item) => (
        <Toast key={item.id} item={item} />
      ))}
    </div>
  )
}
