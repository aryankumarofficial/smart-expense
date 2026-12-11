import { useEffect, useId, useRef } from 'react'

export function ErrorNotice({ message, onRetry }) {
  if (!message) return null
  return (
    <div className="error-notice" role="alert">
      <span>{message}</span>
      {onRetry && <button className="button button-small" onClick={onRetry}>Try again</button>}
    </div>
  )
}

export function Dialog({ title, onDismiss, busy, children }) {
  const dialog = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} className="dialog" aria-labelledby={titleId} onCancel={event => {
      event.preventDefault()
      if (!busy) onDismiss()
    }}>
      <div className="dialog-heading">
        <h2 id={titleId}>{title}</h2>
        <button className="icon-button" type="button" aria-label="Close dialog" onClick={onDismiss} disabled={busy}>×</button>
      </div>
      {children}
    </dialog>
  )
}

export function FormActions({ onDismiss, busy, label }) {
  return (
    <div className="form-actions">
      <button className="button" type="button" onClick={onDismiss} disabled={busy}>Cancel</button>
      <button className="button primary" disabled={busy}>{busy ? 'Saving…' : label}</button>
    </div>
  )
}
