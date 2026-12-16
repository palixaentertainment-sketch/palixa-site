'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase, configured } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import GoogleButton, { useOAuthReturnError } from '@/components/GoogleButton';
import Logo from '@/components/Logo';
import { friendlyAuth } from '@/lib/errors';
import { safeNext } from '@/lib/next';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'), '/');
  const { user, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useOAuthReturnError(setErr);

  useEffect(() => {
    if (!loading && user) router.replace(next);
  }, [loading, user, router, next]);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (!configured) {
      setErr('Palixia is not connected to its database yet. Please try again later.');
      return;
    }
    if (!email.trim() || !password) {
      setErr('Enter your email and password.');
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setErr(friendlyAuth(error));
        return;
      }
      router.push(next);
    } catch {
      setErr('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-content">
        <Logo size="auth" />
        <header className="login-intro">
          <h1 className="h1">Welcome back</h1>
          <p>Log in to your Palixia account.</p>
        </header>

        {err && <div className="login-alert" role="alert">{err}</div>}

        <form className="login-form" onSubmit={submit} noValidate>
          <div className="login-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="login-field">
            <div className="login-field-row">
              <label htmlFor="password">Password</label>
              <Link className="login-forgot" href="/forgot-password">Forgot password?</Link>
            </div>
            <div className="login-password-wrap">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                className="login-toggle"
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button className="login-submit" type="submit" disabled={busy} aria-busy={busy}>
            {busy && <span className="login-spinner" aria-hidden="true" />}
            <span>{busy ? 'Logging in…' : 'Log in'}</span>
          </button>
        </form>

        <GoogleButton returnTo={'/login?next=' + encodeURIComponent(next)} onError={setErr} />
        <p className="login-signup">New to Palixia? <Link href={'/signup' + (params.get('next') ? '?next=' + encodeURIComponent(next) : '')}>Create an account</Link></p>
      </div>

      <footer className="login-footer">
        <p className="login-legal">By continuing, you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>
      </footer>
    </div>
  );
}

export default function Login() {
  return <Suspense fallback={<p className="muted">Loading…</p>}><LoginForm /></Suspense>;
}
