import { formatDay } from '../dates.js';

/** The employee's ID badge, on a lanyard in their department's colour. */
export default function Badge({ employee, department, code }) {
  const name = `${employee.firstName} ${employee.lastName}`.trim();
  const initials = `${employee.firstName.trim()[0] ?? ''}${employee.lastName.trim()[0] ?? ''}`.toUpperCase();
  return (
    <div className="badge-wrap" style={{ '--dept': department?.color ?? '#8A989E' }}>
      <div className="lanyard" aria-hidden="true"><span /><span /></div>
      <div className="clip" aria-hidden="true" />
      <section className="badge" aria-label="ID badge preview">
        <div className="slot" aria-hidden="true" />
        <div className="initials" aria-hidden="true">{initials || '?'}</div>
        <p className="badge-name">{name || 'New employee'}</p>
        <p className="badge-title">{employee.jobTitle || 'Job title'}</p>
        <p className="badge-dept">{department?.name ?? 'No department yet'}</p>
        <dl>
          <div><dt>Username</dt><dd>{employee.username || '–'}</dd></div>
          <div><dt>Joining</dt><dd>{formatDay(employee.joiningDate) || '–'}</dd></div>
          {code && <div><dt>Employee ID</dt><dd>{code}</dd></div>}
        </dl>
      </section>
    </div>
  );
}
