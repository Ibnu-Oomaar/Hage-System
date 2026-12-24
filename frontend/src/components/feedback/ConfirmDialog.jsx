import { useState } from 'react'
import Button from '../common/Button.jsx'
import { Alert } from './States.jsx'
import Modal from './Modal.jsx'

/**
 * `reason` asks for text before confirming: { minLength, maxLength }.
 * `onConfirm` receives that text.
 */
export default function ConfirmDialog({
  title,
  children,
  confirmLabel,
  destructive = false,
  reason,
  loading = false,
  error,
  onConfirm,
  onClose,
}) {
  const [text, setText] = useState('')
  const minLength = reason?.minLength || 1
  const valid = !reason || text.trim().length >= minLength

  return (
    <Modal title={title} onClose={onClose} size="sm">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (valid) onConfirm(text.trim())
        }}
      >
        <div className="text-sm leading-6 text-muted">{children}</div>
        {reason && (
          <label className="mt-4 block text-sm font-medium">
            Reason
            <textarea
              className="field-control mt-1.5"
              rows={3}
              value={text}
              required
              minLength={minLength}
              maxLength={reason.maxLength || 500}
              onChange={(event) => setText(event.target.value)}
            />
            <span className="mt-1 block text-xs font-normal text-muted">
              {minLength > 1 ? `At least ${minLength} characters. ` : ''}The backend checks the reason but does not store
              it.
            </span>
          </label>
        )}
        {error && (
          <Alert tone="error" className="mt-4">
            {error.message}
          </Alert>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant={destructive ? 'solidDanger' : 'primary'} loading={loading} disabled={!valid}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
