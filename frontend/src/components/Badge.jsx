import { colorBand } from '../allocations.js';
import { formatDay } from '../dates.js';

/** The employee's ID badge, on a lanyard in their departments' colours. */
export default function Badge({ employee, allocations, code }) {
  const name = `${employee.firstName} ${employee.lastName}`.trim();
  const initials = `${employee.firstName.trim()[0] ?? ''}${employee.lastName.trim()[0] ?? ''}`.toUpperCase();
  const none = allocations.length === 0;
  const strap = allocations[0]?.department.color ?? '#8A989E';
  const style = {
    '--strap-a': strap,
    '--strap-b': allocations[1]?.department.color ?? strap,
    '--photo': none ? strap : colorBand(allocations, 'to right'),
  };
  return (
    <div className="badge-wrap" style={style}>
      <div className="lanyard" aria-hidden="true"><span /><span /></div>
      <div className="clip" aria-hidden="true" />
      <section className="badge" aria-label="ID badge preview">
        <div className="slot" aria-hidden="true" />
        <div className="initials" aria-hidden="true">{initials || '?'}</div>
        <p className="badge-name">{name || 'New employee'}</p>
        <p className="badge-title">{employee.jobTitle || 'Job title'}</p>
        {none ? <p className="badge-dept">No department yet</p> : (
          <ul className="badge-depts">
            {allocations.map((a) => (
              <li key={a.key} style={{ '--dept': a.department.color }}>
                <span>{a.department.name}</span>{a.percentage && <span>{a.percentage}%</span>}
              </li>
            ))}
          </ul>
        )}
        <dl>
          <div><dt>Username</dt><dd>{employee.username || '–'}</dd></div>
          <div><dt>Joining</dt><dd>{formatDay(employee.joiningDate) || '–'}</dd></div>
          {code && <div><dt>Employee ID</dt><dd>{code}</dd></div>}
        </dl>
      </section>
    </div>
  );
}
