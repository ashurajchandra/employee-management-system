import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { session } from './api.js';
import Departments from './pages/Departments.jsx';
import EmployeeForm from './pages/EmployeeForm.jsx';
import Employees from './pages/Employees.jsx';
import Login from './pages/Login.jsx';

export default function App() {
  const [signedIn, setSignedIn] = useState(Boolean(session.token));
  useEffect(() => session.onEnd(() => setSignedIn(false)), []);

  if (!signedIn) return <Login onSignedIn={() => setSignedIn(true)} />;

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">EMS</Link>
        <nav aria-label="Main">
          <NavLink to="/" end>Employees</NavLink>
          <NavLink to="/departments">Departments</NavLink>
        </nav>
        <button type="button" className="quiet" onClick={() => session.end()}>Sign out</button>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Employees />} />
          <Route path="/employees/new" element={<EmployeeForm key="new" />} />
          <Route path="/employees/:id" element={<EmployeeForm key="edit" />} />
          <Route path="/departments" element={<Departments />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
