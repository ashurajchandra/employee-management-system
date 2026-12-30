import { useId, useRef } from 'react';
import { total } from '../allocations.js';

export default function AllocationFields({ value, departments, error, onChange }) {
  const noteId = useId();
  const list = useRef(null);
  const sum = total(value);
  const message = error || (sum > 100 && `${sum}% allocated. Reduce it by ${sum - 100}%.`);

  const update = (index, change) => onChange(value.map((a, i) => (i === index ? { ...a, ...change } : a)));
  const focusRow = (index) =>
    requestAnimationFrame(() => list.current?.querySelectorAll('select')[index]?.focus());
  const add = () => {
    onChange([...value, { key: crypto.randomUUID(), departmentId: '', percentage: sum < 100 ? String(100 - sum) : '' }]);
    focusRow(value.length);
  };
  const remove = (index) => {
    onChange(value.filter((_, i) => i !== index));
    focusRow(Math.max(0, index - 1));
  };

  return (
    <div className="field" role="group" aria-label="Departments" aria-describedby={noteId}>
      <span className="field-title">Departments</span>
      <ul className="allocations" ref={list}>
        {value.map((a, i) => {
          const name = departments.find((d) => String(d.id) === a.departmentId)?.name ?? `department ${i + 1}`;
          return (
            <li key={a.key}>
              <select aria-label={`Department ${i + 1}`} required value={a.departmentId}
                aria-invalid={message ? true : undefined} onChange={(e) => update(i, { departmentId: e.target.value })}>
                <option value="" disabled>Choose a department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id} disabled={value.some((o, j) => j !== i && o.departmentId === String(d.id))}>{d.name}</option>
                ))}
              </select>
              <span className="percent">
                <input type="number" inputMode="numeric" min={1} max={100} step={1} required value={a.percentage}
                  aria-label={`Percentage in ${name}`} aria-invalid={message ? true : undefined}
                  onChange={(e) => update(i, { percentage: e.target.value })} />
                <span aria-hidden="true">%</span>
              </span>
              {value.length > 1 && (
                <button type="button" className="quiet danger" aria-label={`Remove ${name}`} onClick={() => remove(i)}>Remove</button>
              )}
            </li>
          );
        })}
      </ul>
      <div className="allocation-foot">
        <p id={noteId} className={message ? 'note error' : 'note'} role="status">
          {message || (sum === 100 ? '100% allocated' : `${sum}% allocated, ${100 - sum}% free`)}
        </p>
        {value.length < Math.min(20, departments.length) && (
          <button type="button" className="quiet" onClick={add}>Add another department</button>
        )}
      </div>
    </div>
  );
}
