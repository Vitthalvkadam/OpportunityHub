import { useState } from 'react';
import { api } from './api';

export default function Auth({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      onLogin(await api(`/auth/${isNew ? 'register' : 'login'}`, { method: 'POST', body: form }));
    } catch (err) { setError(err.message); }
    setBusy(false);
  }
  const field = (key, type, label) => (
    <label className="block text-sm">{label}
      <input type={type} required value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );

  return (
    <form onSubmit={submit} className="card mx-auto max-w-sm space-y-3">
      <h2 className="text-xl font-bold">{isNew ? 'Create account' : 'Log in'}</h2>
      {isNew && field('name', 'text', 'Name')}
      {field('email', 'email', 'Email')}
      {field('password', 'password', 'Password')}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? 'Please wait…' : isNew ? 'Create account' : 'Log in'}</button>
      <button type="button" className="text-sm text-indigo-600" onClick={() => { setIsNew(!isNew); setError(''); }}>
        {isNew ? 'I already have an account' : 'Create a new account'}
      </button>
    </form>
  );
}
