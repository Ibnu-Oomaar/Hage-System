import { useEffect, useId, useRef } from 'react'
import Icon from '../common/Icon.jsx'

/*
 * Built on the native <dialog>, which traps focus, closes on Escape and returns
 * focus to the button that opened it. Mount it only while it should be open.
 * `size="drawer"` slides in from the right, for long forms and record views.
 */
const LAYOUTS = {
  sm: 'modal-pop m-auto w-[calc(100%-2rem)] max-w-md max-h-[90vh] rounded-2xl border',
  md: 'modal-pop m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[90vh] rounded-2xl border',
  drawer: 'modal-drawer my-0 ml-auto mr-0 h-dvh max-h-dvh w-full max-w-2xl border-l sm:rounded-l-3xl',
}

export default function Modal({ title, description, onClose, children, size = 'md' }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`${LAYOUTS[size]} overflow-y-auto border-line bg-raised p-0 text-ink`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-line bg-raised px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 id={titleId} className="truncate text-lg font-semibold">
            {title}
          </h2>
          {description && <p className="truncate text-xs text-muted">{description}</p>}
        </div>
        <button
          type="button"
          className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line text-muted hover:border-primary hover:text-ink"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="p-5 sm:px-6">{children}</div>
    </dialog>
  )
}
