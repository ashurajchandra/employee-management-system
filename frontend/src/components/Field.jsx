import { cloneElement, useId } from 'react';

/** Label, control, hint and error, wired together for screen readers. */
export default function Field({ label, hint, error, optional, children }) {
  const id = useId();
  const note = error || hint;
  return (
    <div className="field">
      <label htmlFor={id}>
        {label} {optional && <span className="muted">(optional)</span>}
      </label>
      {cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': note ? `${id}-note` : undefined,
      })}
      {note && <p id={`${id}-note`} className={error ? 'note error' : 'note'}>{note}</p>}
    </div>
  );
}
