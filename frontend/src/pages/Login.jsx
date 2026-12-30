import { useState } from 'react';
import { api, session } from '../api.js';
import Field from '../components/Field.jsx';

export default function Login({ onSignedIn }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const { token } = await api.login(form);
      session.start(token);
      onSignedIn();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>Sign in to EMS</h1>
        <p className="muted">Onboard employees and keep departments in order.</p>
        <Field label="Username"><input name="username" autoComplete="username" autoCapitalize="none" required autoFocus /></Field>
        <Field label="Password"><input name="password" type="password" autoComplete="current-password" required /></Field>
        {error && <p className="alert" role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {busy && <p className="note" role="status">The first sign-in after a quiet spell can take up to a minute.</p>}
      </form>
    </main>
  );
}
