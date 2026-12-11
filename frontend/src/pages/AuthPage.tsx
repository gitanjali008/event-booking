import { FormEvent, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { authApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { Alert } from '../components/Alert';
import { FormField } from '../components/FormField';

/** One page for both login and registration; `mode` decides which. */
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const auth = isRegister
        ? await authApi.register(form.name, form.email, form.password)
        : await authApi.login(form.email, form.password);
      signIn(auth);
      const from = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-64px)] lg:grid-cols-2">
      <section className="hidden flex-col justify-center bg-gradient-to-br from-indigo-700 via-violet-600 to-fuchsia-600 p-12 text-white lg:flex">
        <p className="text-5xl" aria-hidden>
          🎟️ 🎤 🏏 🎭
        </p>
        <h1 className="mt-6 text-4xl font-extrabold leading-tight">Your next great night out starts here.</h1>
        <p className="mt-4 max-w-md text-lg text-indigo-100">Concerts, conferences, matches and theatre: find an event, pick your seats, and you're in.</p>
      </section>

      <section className="flex items-center justify-center p-6">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-5 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{isRegister ? 'Create your account' : 'Welcome back'}</h2>
            <p className="mt-1 text-sm text-slate-500">{isRegister ? 'It takes less than a minute.' : 'Log in to book your tickets.'}</p>
          </div>

          {error && <Alert kind="error" message={error} />}

          {isRegister && <FormField label="Full name" value={form.name} onChange={set('name')} required autoComplete="name" />}
          <FormField label="Email" type="email" value={form.email} onChange={set('email')} required autoComplete="email" />
          <FormField
            label="Password"
            type="password"
            value={form.password}
            onChange={set('password')}
            required
            minLength={isRegister ? 6 : undefined}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />

          <button type="submit" disabled={busy} className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>

          <p className="text-center text-sm text-slate-500">
            {isRegister ? 'Already have an account? ' : 'New here? '}
            <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-indigo-600 hover:underline">
              {isRegister ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}
