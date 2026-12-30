import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { colorBand } from '../allocations.js';
import { employeeStatus, formatDay } from '../dates.js';

export default function Employees() {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const [departments, setDepartments] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(params.get('search') ?? '');

  const filters = {
    search: params.get('search') ?? '',
    departmentId: params.get('departmentId') ?? '',
    status: params.get('status') ?? '',
    page: params.get('page') ?? '',
  };
  const filtered = Boolean(filters.search || filters.departmentId || filters.status);

  const update = (changes) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('page');
      for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key);
      return next;
    }, { replace: true, state });

  useEffect(() => {
    const abort = new AbortController();
    api.departments(abort.signal).then(setDepartments, () => {});
    return () => abort.abort();
  }, []);

  // Wait for a pause in typing before searching.
  useEffect(() => {
    if (search.trim() === filters.search) return undefined;
    const timer = setTimeout(() => update({ search: search.trim() }), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const abort = new AbortController();
    setError('');
    api.employees(filters, abort.signal).then(setResult, (err) => {
      if (err.name !== 'AbortError') setError(err.message);
    });
    return () => abort.abort();
  }, [params.toString()]);

  const clear = () => {
    setSearch('');
    setParams({}, { replace: true });
  };
  const pages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;

  return (
    <>
      <div className="page-head">
        <h1>Employees</h1>
        <Link className="primary" to="/employees/new">Onboard employee</Link>
      </div>
      {state?.message && <p className="success" role="status">{state.message}</p>}

      <div className="filters">
        <input type="search" aria-label="Search employees" placeholder="Search name, username, email or title"
          maxLength={100} value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Department" value={filters.departmentId} onChange={(e) => update({ departmentId: e.target.value })}>
          <option value="">All departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select aria-label="Status" value={filters.status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">Any status</option>
          <option value="active">Active or joining</option>
          <option value="left">Left</option>
        </select>
      </div>

      {error && <p className="alert" role="alert">{error}</p>}
      {!result && !error && <p className="muted" role="status">Loading employees…</p>}

      {result?.total === 0 && (
        <div className="empty">
          <h2>{filtered ? 'No one matches these filters' : 'No employees yet'}</h2>
          {filtered
            ? <button type="button" className="secondary" onClick={clear}>Clear filters</button>
            : <p>Onboard your first employee to start the list.</p>}
        </div>
      )}

      {result?.total > 0 && (
        <>
          <table className="people">
            <thead>
              <tr><th>Employee</th><th>Departments</th><th>Job title</th><th>Joining date</th><th>Status</th></tr>
            </thead>
            <tbody>
              {result.items.map((e) => {
                const status = employeeStatus(e);
                return (
                  <tr key={e.id} style={{ '--band': colorBand(e.allocations) }}>
                    <td className="who">
                      <Link to={`/employees/${e.id}`}>{e.firstName} {e.lastName}</Link>
                      <span className="muted">{e.username}</span>
                    </td>
                    <td data-label="Departments">
                      {e.allocations.map((a) => (
                        <span className="share" key={a.department.id}>{a.department.name} <span className="muted">{a.percentage}%</span></span>
                      ))}
                    </td>
                    <td data-label="Job title">{e.jobTitle}</td>
                    <td data-label="Joining date">{formatDay(e.joiningDate)}</td>
                    <td data-label="Status"><span className={`status ${status.key}`}>{status.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="pager">
            <span className="muted">{result.total} {result.total === 1 ? 'employee' : 'employees'}</span>
            {pages > 1 && (
              <span>
                <button type="button" className="secondary" disabled={result.page <= 1} onClick={() => update({ page: String(result.page - 1) })}>Previous</button>
                Page {result.page} of {pages}
                <button type="button" className="secondary" disabled={result.page >= pages} onClick={() => update({ page: String(result.page + 1) })}>Next</button>
              </span>
            )}
          </div>
        </>
      )}
    </>
  );
}
