'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase, configured } from '@/lib/supabase';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!configured) { setError('Palixia is not connected to its database yet.'); return; }
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError || !data.session) {
        setError('This password reset link is invalid or has expired. Request a new one to continue.');
      } else {
        setReady(true);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' && session) { setReady(true); setError(''); }
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (password.length < 8) { setError('Your password must be at least 8 characters.'); return; }
    if (password !== confirm) { setError('The passwords do not match.'); return; }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) { setError('We could not update your password. Please request a new reset link and try again.'); return; }
    setSaved(true);
    await supabase.auth.signOut();
  }

  return (
    <div className="stack authcol">
      <h1 className="h1">Choose a new password</h1>
      {saved ? (
        <>
          <p>Your password has been updated. You can now log in with your new password.</p>
          <div><Link className="btn" href="/login">Log in</Link></div>
        </>
      ) : ready ? (
        <form className="card" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="password">New password</label>
            <input id="password" className="in" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
            <span className="fine">Use at least 8 characters.</span>
          </div>
          <div className="field">
            <label htmlFor="confirm">Confirm new password</label>
            <input id="confirm" className="in" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
          </div>
          <p className="msg-err" role="alert">{error}</p>
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Updating...' : 'Update password'}</button>
        </form>
      ) : (
        <>
          <p className="msg-err" role="alert">{error || 'Checking your reset link...'}</p>
          {error && <div><Link className="btn" href="/forgot-password">Request a new link</Link></div>}
        </>
      )}
    </div>
  );
}
