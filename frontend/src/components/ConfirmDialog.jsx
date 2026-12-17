import { useEffect } from 'react';

// A popup that asks the user to confirm an action before it happens.
// `danger` (the default) shows the confirm button in red, for actions such as cancelling.
export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel = 'No',
  danger = true,
  busy,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape' && !busy) onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [busy, onClose]);

  return (
    <div className="overlay" onClick={() => !busy && onClose()}>
      <div
        className="card dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        <div className="actions">
          <button className="btn btn-light" onClick={onClose} disabled={busy} autoFocus>
            {cancelLabel}
          </button>
          <button className={danger ? 'btn btn-danger' : 'btn'} onClick={onConfirm} disabled={busy}>
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
