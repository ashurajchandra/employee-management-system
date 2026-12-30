import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { total } from '../allocations.js';
import AllocationFields from '../components/AllocationFields.jsx';
import Badge from '../components/Badge.jsx';
import ConfirmButton from '../components/ConfirmButton.jsx';
import Field from '../components/Field.jsx';
import { today } from '../dates.js';

const blank = () => ({
  firstName: '', lastName: '', username: '', email: '', phone: '',
  jobTitle: '', allocations: [{ key: 'first', departmentId: '', percentage: '100' }], joiningDate: today(), status: 'active',
});

const suggestUsername = (first, last) =>
  [first, last]
    .map((s) => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter(Boolean)
    .join('.')
    .slice(0, 30);

export default function EmployeeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const formRef = useRef(null);
  const [employee, setEmployee] = useState(id ? null : blank);
  const [code, setCode] = useState('');
  const [departments, setDepartments] = useState(null);
  const [usernameEdited, setUsernameEdited] = useState(Boolean(id));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    Promise.all([api.departments(abort.signal), id && api.employee(id, abort.signal)]).then(
      ([list, found]) => {
        setDepartments(list);
        if (!found) return;
        const { department: _department, allocations, code: foundCode, id: _id, ...rest } = found;
        setEmployee({
          ...rest,
          allocations: allocations.map((a) => ({
            key: `d${a.department.id}`, departmentId: String(a.department.id), percentage: String(a.percentage),
          })),
        });
        setCode(foundCode);
      },
      (err) => err.name !== 'AbortError' && setMessage(err.message),
    );
    return () => abort.abort();
  }, [id]);

  if (!employee || !departments) {
    return (
      <>
        <Link to="/" className="back">Back to employees</Link>
        {message ? <p className="alert" role="alert">{message}</p> : <p className="muted" role="status">Loading…</p>}
      </>
    );
  }

  const set = (field) => (event) => {
    const { value } = event.target;
    setErrors((e) => ({ ...e, [field]: undefined }));
    if (field === 'username') setUsernameEdited(value !== '');
    setEmployee((current) => {
      const next = { ...current, [field]: value };
      if (!usernameEdited && (field === 'firstName' || field === 'lastName')) {
        next.username = suggestUsername(next.firstName, next.lastName);
      }
      return next;
    });
  };
  const bind = (field) => ({ value: employee[field], onChange: set(field) });

  async function run(action, done) {
    setBusy(true);
    setMessage('');
    try {
      await action();
      navigate('/', { state: { message: done } });
    } catch (err) {
      setErrors(err.fields ?? {});
      setMessage(err.message);
      setBusy(false);
      requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus());
    }
  }

  const name = `${employee.firstName} ${employee.lastName}`.trim();
  const submit = (event) => {
    event.preventDefault();
    if (total(employee.allocations) > 100) {
      formRef.current.querySelector('.allocations input').focus();
      return;
    }
    const allocations = employee.allocations.map((a) => ({
      departmentId: Number(a.departmentId), percentage: Number(a.percentage),
    }));
    run(() => api.saveEmployee(id, { ...employee, allocations }), id ? `${name}'s details were saved.` : `${name} was onboarded.`);
  };

  return (
    <>
      <Link to="/" className="back">Back to employees</Link>
      <h1>{id ? 'Edit employee' : 'Onboard employee'}</h1>
      {departments.length === 0 && (
        <p className="alert">Every employee belongs to a department. <Link to="/departments">Add a department</Link> first.</p>
      )}
      <div className="onboard">
        <form ref={formRef} onSubmit={submit}>
          <fieldset>
            <legend>Person</legend>
            <div className="pair">
              <Field label="First name" error={errors.firstName}><input required maxLength={60} {...bind('firstName')} /></Field>
              <Field label="Last name" error={errors.lastName}><input required maxLength={60} {...bind('lastName')} /></Field>
            </div>
            <Field label="Username" error={errors.username} hint={id ? undefined : 'Filled in from the name. Change it if you like.'}>
              <input required minLength={3} maxLength={30} autoCapitalize="none" spellCheck={false} {...bind('username')} />
            </Field>
            <div className="pair">
              <Field label="Email" error={errors.email}><input type="email" required maxLength={200} {...bind('email')} /></Field>
              <Field label="Phone" optional error={errors.phone}><input type="tel" maxLength={20} {...bind('phone')} /></Field>
            </div>
          </fieldset>
          <fieldset>
            <legend>Job</legend>
            <Field label="Job title" error={errors.jobTitle}><input required maxLength={80} {...bind('jobTitle')} /></Field>
            <AllocationFields value={employee.allocations} departments={departments} error={errors.allocations}
              onChange={(allocations) => {
                setErrors((e) => ({ ...e, allocations: undefined }));
                setEmployee((current) => ({ ...current, allocations }));
              }} />
            <div className="pair">
              <Field label="Joining date" error={errors.joiningDate}><input type="date" required max="9999-12-31" {...bind('joiningDate')} /></Field>
              {id && (
                <Field label="Status" error={errors.status}>
                  <select {...bind('status')}><option value="active">Active</option><option value="left">Left the company</option></select>
                </Field>
              )}
            </div>
          </fieldset>
          {message && !Object.values(errors).some(Boolean) && <p className="alert" role="alert">{message}</p>}
          <div className="actions">
            <button type="submit" className="primary" disabled={busy || departments.length === 0}>
              {busy ? 'Saving…' : id ? 'Save changes' : 'Onboard employee'}
            </button>
            {id && (
              <ConfirmButton label="Delete employee" question="Delete this record for good?" confirmLabel="Delete" disabled={busy}
                onConfirm={() => run(() => api.removeEmployee(id), `${name} was deleted.`)} />
            )}
          </div>
        </form>
        <Badge employee={employee} code={code} allocations={employee.allocations
          .map((a) => ({ ...a, department: departments.find((d) => String(d.id) === a.departmentId) }))
          .filter((a) => a.department)} />
      </div>
    </>
  );
}
