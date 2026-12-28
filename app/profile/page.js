'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { friendly } from '@/lib/errors';
import { checkImage, uploadImage } from '@/lib/upload';
import { fmtNum, validUsername } from '@/lib/format';
import Guard from '@/components/Guard';
import Avatar from '@/components/Avatar';
import './profile-exact.css';

function ProfileForm() {
  const { user, profile, refresh, signOut } = useAuth();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [country, setCountry] = useState('');
  const [file, setFile] = useState(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [preview, setPreview] = useState('');
  const [counts, setCounts] = useState({ followers: 0, following: 0 });
  const [formOpen, setFormOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [authorBusy, setAuthorBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name || '');
    setUsername(profile.username || '');
    setBio(profile.bio || '');
    setCountry(profile.country || '');
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      const [followers, following] = await Promise.all([
        supabase.rpc('author_stats', { p_author: user.id }),
        supabase.from('follows').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      ]);
      if (active) setCounts({
        followers: followers.data?.followers || 0,
        following: following.count || 0,
      });
    })();
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pickPhoto(event) {
    const selected = event.target.files?.[0] || null;
    setErr('');
    setOk('');
    if (selected) {
      const problem = checkImage(selected, 1);
      if (problem) {
        setErr(problem);
        event.target.value = '';
        setFile(null);
        return;
      }
    }
    setFile(selected);
    setRemoveAvatar(false);
    setDirty(true);
  }

  function markEdited(setter) {
    return (event) => {
      setter(event.target.value);
      setDirty(true);
      setErr('');
      setOk('');
    };
  }

  function getOwnAvatarPath(url) {
    if (!url || !user?.id) return null;
    try {
      const pathname = new URL(url).pathname;
      const marker = '/storage/v1/object/public/avatars/';
      const markerIndex = pathname.indexOf(marker);
      if (markerIndex < 0) return null;
      const path = decodeURIComponent(pathname.slice(markerIndex + marker.length));
      return path.startsWith(user.id + '/') ? path : null;
    } catch {
      return null;
    }
  }

  async function save(event) {
    event.preventDefault();
    setErr('');
    setOk('');
    const cleanUsername = username.trim().replace(/^@+/, '').toLowerCase();
    if (!name.trim()) { setErr('Enter your name.'); return; }
    if (!validUsername(cleanUsername)) {
      setErr('Usernames use 3 to 24 letters, numbers or underscores.');
      return;
    }
    setBusy(true);
    try {
      const previousAvatarUrl = profile.avatar_url || null;
      let avatar_url = previousAvatarUrl;
      if (file) avatar_url = await uploadImage('avatars', user.id, file);
      else if (removeAvatar) avatar_url = null;

      const { error } = await supabase.from('profiles').update({
        name: name.trim(),
        username: cleanUsername,
        bio: bio.trim() || null,
        country: country.trim() || null,
        avatar_url,
      }).eq('id', user.id);

      if (error) {
        if (file) {
          const uploadedPath = getOwnAvatarPath(avatar_url);
          if (uploadedPath) await supabase.storage.from('avatars').remove([uploadedPath]);
        }
        throw error;
      }

      setFile(null);
      setRemoveAvatar(false);
      if (previousAvatarUrl && previousAvatarUrl !== avatar_url) {
        const previousPath = getOwnAvatarPath(previousAvatarUrl);
        if (previousPath) {
          const { error: cleanupError } = await supabase.storage.from('avatars').remove([previousPath]);
          if (cleanupError) setOk('Profile saved, but the previous picture could not be cleaned up.');
        }
      }
      await refresh();
      setDirty(false);
      setOk((current) => current || 'Your profile has been updated.');
    } catch (error) {
      setErr(error?.code === '23505'
        ? 'That username is taken. Try another.'
        : friendly(error, 'We could not save your profile. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  async function becomeAuthor() {
    setErr('');
    setAuthorBusy(true);
    const { error } = await supabase.rpc('become_author');
    if (error) {
      setErr(friendly(error, 'We could not update your account. Please try again.'));
      setAuthorBusy(false);
      return;
    }
    await refresh();
    setAuthorBusy(false);
  }

  const role = profile.role || 'reader';
  const isAdmin = role === 'admin';
  const isAuthor = role === 'author' || isAdmin;
  const publicPage = isAuthor && profile.username
    ? '/author/' + encodeURIComponent(profile.username)
    : '/profile';
  const displayName = profile.name || profile.username || 'Palixia reader';

  return (
    <main className="profile-page profile-exact">
      <section className="p-top">
        <div className="p-id">
          <button className="p-avatar" type="button" onClick={() => document.getElementById('p-photo')?.click()} aria-label="Change profile photo">
            <Avatar src={removeAvatar ? null : preview || profile.avatar_url} name={displayName} size="74px" />
          </button>
          <input id="p-photo" type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pickPhoto} />
          {profile.avatar_url && !removeAvatar && (
            <button className="p-btn secondary" type="button" onClick={() => {
              setFile(null);
              setRemoveAvatar(true);
              setDirty(true);
              setErr('');
              setOk('');
            }}>
              Remove profile picture
            </button>
          )}
          {removeAvatar && <span className="p-bio">Your picture will be removed when you save your profile.</span>}
          <div className="p-name">
            <h1>{displayName}</h1>
            <div className="p-handle-row">
              <span className="p-handle">@{profile.username || 'username'}</span>
              <span className="p-chip">{role.charAt(0).toUpperCase() + role.slice(1)}</span>
            </div>
          </div>
        </div>
        <span className="p-bio">{profile.bio || 'Welcome to your Palixia profile.'}</span>
        <div className="p-stats">
          <span><b>{fmtNum(counts.followers)}</b> Followers</span>
          <span><b>{fmtNum(counts.following)}</b> Following</span>
        </div>
        <div className="p-actions">
          <button className="p-btn primary" type="button" onClick={() => setFormOpen((open) => !open)} aria-expanded={formOpen} aria-controls="p-form">
            {formOpen ? 'Close' : 'Edit profile'}
          </button>
          <Link className="p-btn secondary" href={publicPage}>Public page</Link>
        </div>
      </section>

      <form className={formOpen ? 'p-form open' : 'p-form'} id="p-form" onSubmit={save} noValidate>
        <h2>Personal information</h2>
        <div className="p-field">
          <label htmlFor="p-name">Full name</label>
          <input className="p-input" id="p-name" value={name} onChange={markEdited(setName)} maxLength={80} autoComplete="name" />
        </div>
        <div className="p-field">
          <label htmlFor="p-username">Username</label>
          <input className="p-input" id="p-username" value={username} onChange={markEdited(setUsername)} maxLength={24} autoCapitalize="none" autoComplete="username" spellCheck="false" />
        </div>
        <div className="p-field">
          <label htmlFor="p-bio">Bio <span>{bio.length}/500</span></label>
          <textarea className="p-input" id="p-bio" value={bio} onChange={markEdited(setBio)} maxLength={500} />
        </div>
        <div className="p-field">
          <label htmlFor="p-country">Country (optional)</label>
          <input className="p-input" id="p-country" value={country} onChange={markEdited(setCountry)} maxLength={60} autoComplete="country-name" />
        </div>
        {err && <p className="p-message error" role="alert">{err}</p>}
        {ok && <p className="p-message success" role="status">{ok}</p>}
      </form>

      <section className="p-section">
        <h2>Your space</h2>
        <div className="p-list">
          <Link className="p-row" href="/sparks">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" /><path d="M3 5v14a2 2 0 0 0 2 2h16v-5" /><path d="M18 12a2 2 0 0 0 0 4h4v-4z" /></svg>
            <span className="t"><b>Sparks Wallet</b><span>Top up and view history</span></span>
            <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </Link>
          {isAuthor ? (
            <Link className="p-row" href="/dashboard">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
              <span className="t"><b>Author dashboard</b><span>Books, chapters and story stats</span></span>
              <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </Link>
          ) : (
            <button className="p-row p-row-button" type="button" onClick={becomeAuthor} disabled={authorBusy}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
              <span className="t"><b>{authorBusy ? 'Setting up author account…' : 'Become an author'}</b><span>Start publishing your stories on Palixia</span></span>
              <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          )}
          {isAdmin && (
            <Link className="p-row" href="/admin">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
              <span className="t"><b>Admin dashboard</b><span>Manage Palixia and verification badges</span></span>
              <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </Link>
          )}
        </div>
      </section>

      {err && !formOpen && <p className="p-message error" role="alert">{err}</p>}
      <button className="p-signout" type="button" onClick={signOut}>Sign out</button>
      <div className={dirty ? 'p-save on' : 'p-save'}>
        <button type="submit" form="p-form" disabled={busy}>{busy ? 'Saving changes…' : 'Save changes'}</button>
      </div>
    </main>
  );
}

export default function ProfilePage() {
  return <Guard><ProfileForm /></Guard>;
}
