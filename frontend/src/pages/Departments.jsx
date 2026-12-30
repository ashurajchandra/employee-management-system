import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import ConfirmButton from '../components/ConfirmButton.jsx';
import Field from '../components/Field.jsx';

const COLORS = [
  ['Blue', '#2F5FD0'], ['Magenta', '#B8336A'], ['Green', '#1E7F5C'], ['Orange', '#C2570C'],
  ['Violet', '#7447B8'], ['Teal', '#0E7C8B'], ['Red', '#B3261E'], ['Olive', '#6B6F12'],
];

function DepartmentForm({ department, defaultColor, onSaved, onCancel }) {
  const [values, setValues] = useState({
    name: department?.name ?? '', description: department?.description ?? '', color: department?.color ?? defaultColor,
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await api.saveDepartment(department?.id, values);
      onSaved();
    } catch (err) {
      setErrors(err.fields ?? {});
      setMessage(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="dept-form" onSubmit={submit}>
      <Field label="Name" error={errors.name}><input required autoFocus maxLength={60} value={values.name} onChange={set('name')} /></Field>
      <Field label="Description" optional error={errors.description}><input maxLength={200} value={values.description} onChange={set('description')} /></Field>
      <fieldset className="swatches">
        <legend>Badge colour</legend>
        {COLORS.map(([label, hex]) => (
          <label key={hex} title={label} style={{ '--dept': hex }}>
            <input type="radio" name="color" value={hex} checked={values.color === hex} onChange={set('color')} aria-label={label} />
          </label>
        ))}
      </fieldset>
      {message && !errors.name && <p className="alert" role="alert">{message}</p>}
      <div className="actions">
        <button type="submit" className="primary" disabled={busy}>{department ? 'Save changes' : 'Add department'}</button>
        <button type="button" className="quiet" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function Departments() {
  const [departments, setDepartments] = useState(null);
  const [editing, setEditing] = useState(null); // a department id, or 'new'
  const [error, setError] = useState('');

  const load = () => api.departments().then(setDepartments, (err) => setError(err.message));
  useEffect(() => { load(); }, []);

  const saved = () => { setEditing(null); setError(''); return load(); };
  const remove = async (d) => {
    try {
      await api.removeDepartment(d.id);
      await saved();
    } catch (err) {
      setError(err.message);
    }
  };
  const nextColor = COLORS.find(([, hex]) => !departments?.some((d) => d.color === hex))?.[1] ?? COLORS[0][1];

  return (
    <>
      <div className="page-head">
        <h1>Departments</h1>
        {departments && editing !== 'new' && <button type="button" className="primary" onClick={() => setEditing('new')}>Add department</button>}
      </div>
      {error && <p className="alert" role="alert">{error}</p>}
      {!departments && !error && <p className="muted" role="status">Loading departments…</p>}
      {editing === 'new' && <DepartmentForm defaultColor={nextColor} onSaved={saved} onCancel={() => setEditing(null)} />}
      {departments?.length === 0 && editing !== 'new' && (
        <div className="empty"><h2>No departments yet</h2><p>Add one so you can onboard employees into it.</p></div>
      )}
      <ul className="depts">
        {departments?.map((d) => (
          <li key={d.id} style={{ '--dept': d.color }}>
            {editing === d.id ? <DepartmentForm department={d} onSaved={saved} onCancel={() => setEditing(null)} /> : (
              <>
                <div className="dept-text">
                  <h2>{d.name}</h2>
                  {d.description && <p className="muted">{d.description}</p>}
                </div>
                <Link to={`/?departmentId=${d.id}`}>{d.employeeCount} {d.employeeCount === 1 ? 'employee' : 'employees'}</Link>
                <span className="dept-actions">
                  <button type="button" className="quiet" aria-label={`Edit ${d.name}`} onClick={() => setEditing(d.id)}>Edit</button>
                  {d.employeeCount === 0 && (
                    <ConfirmButton label="Delete" question={`Delete ${d.name}?`} confirmLabel="Delete" onConfirm={() => remove(d)} />
                  )}
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
