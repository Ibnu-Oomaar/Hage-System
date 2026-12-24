import { useEffect, useId, useRef } from 'react'
import Icon from '../common/Icon.jsx'

/*
 * Built on the native <dialog>, which traps focus, closes on Escape and returns
 * focus to the button that opened it. Mount it only while it should be open.
 */
export default function Modal({ title, onClose, children, size = 'md' }) {
  const ref = useRef(null)
  const titleId = useId()
  const widths = { sm: 'max-w-md', md: 'max-w-2xl' }

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`m-auto w-[calc(100%-2rem)] ${widths[size]} max-h-[90vh] overflow-y-auto rounded-2xl border border-line bg-raised p-0 text-ink`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-raised px-5 py-4">
        <h2 id={titleId} className="min-w-0 truncate text-lg font-semibold">
          {title}
        </h2>
        <button
          type="button"
          className="rounded-lg p-1.5 text-muted hover:bg-card hover:text-ink"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}
