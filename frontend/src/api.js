const configured = import.meta.env.VITE_API_URL || 'http://localhost:4000';
// Render hands over a bare host name, so add the scheme when it is missing.
const base = (/^https?:\/\//.test(configured) ? configured : `https://${configured}`).replace(/\/+$/, '');

const TOKEN_KEY = 'ems.token';
let onSignedOut = () => {};

export const session = {
  get token() {
    return localStorage.getItem(TOKEN_KEY);
  },
  start: (token) => localStorage.setItem(TOKEN_KEY, token),
  end() {
    localStorage.removeItem(TOKEN_KEY);
    onSignedOut();
  },
  onEnd(fn) {
    onSignedOut = fn;
  },
};

async function request(method, path, { body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${base}/api${path}`, {
      method,
      signal,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(session.token && { Authorization: `Bearer ${session.token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (res.ok && data !== null) return data;
  if (res.status === 401 && session.token) session.end();
  const error = new Error(data?.error ?? 'The server gave an unexpected answer. Try again in a minute.');
  error.fields = data?.fields ?? {};
  throw error;
}

export const api = {
  login: (body) => request('POST', '/auth/login', { body }),
  departments: (signal) => request('GET', '/departments', { signal }),
  saveDepartment: (id, body) => request(id ? 'PUT' : 'POST', id ? `/departments/${id}` : '/departments', { body }),
  removeDepartment: (id) => request('DELETE', `/departments/${id}`),
  employees(filters, signal) {
    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    return request('GET', `/employees?${query}`, { signal });
  },
  employee: (id, signal) => request('GET', `/employees/${id}`, { signal }),
  saveEmployee: (id, body) => request(id ? 'PUT' : 'POST', id ? `/employees/${id}` : '/employees', { body }),
  removeEmployee: (id) => request('DELETE', `/employees/${id}`),
};
