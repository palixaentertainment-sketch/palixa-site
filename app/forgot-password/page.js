'use client';
import { useState } from 'react';
import Link from 'next/link';
import { supabase, configured } from '@/lib/supabase';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!configured) { setError('Palixia is not connected to its database yet. Please try again later.'); return; }
    if (!/^\\S+@\\S+\\.\\S+$/.test(email.trim())) { setError('Enter a valid email address.'); return; }
    setBusy(true);
    const { error: requestError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (requestError) { setError('We could not send the reset email right now. Please try again in a moment.'); return; }
    setSent(true);
  }

  return (
    <div className="stack authcol">
      <h1 className="h1">Forgot your password?</h1>
      {sent ? (
        <>
          <p>If an account exists for <b>{email}</b>, we’ve sent a password reset link. Check your inbox and spam folder.</p>
          <p className="muted">The link may expire, so use it soon.</p>
          <div><Link className="btn" href="/login">Back to log in</Link></div>
        </>
      ) : (
        <>
          <p className="muted">Enter the email address linked to your Palixia account. We’ll send you a secure link to choose a new password.</p>
          <form className="card" onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="email">Email address</label>
              <input id="email" className="in" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </div>
            <p className="msg-err" role="alert">{error}</p>
            <button className="btn" type="submit" disabled={busy}>{busy ? 'Sending...' : 'Send reset link'}</button>
          </form>
          <p className="muted"><Link className="linkbtn" href="/login">Back to log in</Link></p>
        </>
      )}
    </div>
  );
}
