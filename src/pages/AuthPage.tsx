import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { isLocalMode, isSupabaseConfigured } from '../lib/supabaseClient';

export default function AuthPage() {
  const navigate = useNavigate();
  const { login, signup } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [error, setError] = useState<string | null>(null);
  const canAuth = isSupabaseConfigured || isLocalMode;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setError(null);
    const action = mode === 'login' ? login : signup;
    action(email.trim(), password.trim()).then((message) => {
      if (message) {
        setError(message);
        return;
      }
      navigate('/');
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="card w-full max-w-md">
        <h1 className="text-xl font-semibold">
          {mode === 'login' ? 'Sign in' : 'Create account'}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {mode === 'login'
            ? 'Use your email and password to sign in.'
            : 'Sign up and wait for admin approval before you can access.'}
        </p>
        {!isSupabaseConfigured && (
          <p className="text-xs text-amber-400">
            Supabase is not configured. Running in local mode. Data is stored in your
            browser only.
          </p>
        )}
        <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
          <input
            className="input"
            placeholder="name@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            required
          />
          <input
            className="input"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            required
          />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <button className="btn w-full" type="submit" disabled={!canAuth}>
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <button
          className="btn btn-ghost mt-3 w-full"
          onClick={() =>
            setMode((current) => (current === 'login' ? 'signup' : 'login'))
          }
          disabled={!canAuth}
        >
          {mode === 'login'
            ? 'Need an account? Sign up'
            : 'Have an account? Sign in'}
        </button>
      </div>
    </div>
  );
}
