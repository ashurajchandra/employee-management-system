import { useState } from 'react';

/** Asks once, in place, before doing something that can't be undone. */
export default function ConfirmButton({ label, question, confirmLabel, onConfirm, disabled }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="quiet danger" disabled={disabled} onClick={() => setAsking(true)}>{label}</button>
    );
  }
  return (
    <span className="confirm" role="group" aria-label={question}>
      <span>{question}</span>
      <button type="button" className="danger-solid" disabled={disabled} onClick={async () => { await onConfirm(); setAsking(false); }}>
        {confirmLabel}
      </button>
      <button type="button" className="quiet" autoFocus onClick={() => setAsking(false)}>Keep</button>
    </span>
  );
}
