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

const COUNTRIES = [
  'Afghanistan','Albania','Algeria','Andorra','Angola','Argentina','Armenia','Australia','Austria','Azerbaijan',
  'Bahamas','Bahrain','Bangladesh','Barbados','Belgium','Benin','Bhutan','Bolivia','Botswana','Brazil','Bulgaria','Burkina Faso','Burundi',
  'Cambodia','Cameroon','Canada','Cape Verde','Central African Republic','Chad','Chile','China','Colombia','Comoros','Congo','Costa Rica','Croatia','Cuba','Cyprus','Czechia',
  'Democratic Republic of the Congo','Denmark','Djibouti','Dominican Republic',
  'Ecuador','Egypt','El Salvador','Equatorial Guinea','Eritrea','Estonia','Eswatini','Ethiopia',
  'Fiji','Finland','France',
  'Gabon','Gambia','Georgia','Germany','Ghana','Greece','Guatemala','Guinea','Guinea-Bissau','Guyana',
  'Haiti','Honduras','Hungary',
  'Iceland','India','Indonesia','Iran','Iraq','Ireland','Israel','Italy','Ivory Coast',
  'Jamaica','Japan','Jordan',
  'Kazakhstan','Kenya','Kuwait','Kyrgyzstan',
  'Laos','Latvia','Lebanon','Lesotho','Liberia','Libya','Lithuania','Luxembourg',
  'Madagascar','Malawi','Malaysia','Maldives','Mali','Malta','Mauritania','Mauritius','Mexico','Moldova','Monaco','Mongolia','Montenegro','Morocco','Mozambique','Myanmar',
  'Namibia','Nepal','Netherlands','New Zealand','Nicaragua','Niger','Nigeria','North Korea','North Macedonia','Norway',
  'Oman',
  'Pakistan','Palestine','Panama','Papua New Guinea','Paraguay','Peru','Philippines','Poland','Portugal',
  'Qatar',
  'Romania','Russia','Rwanda',
  'Saudi Arabia','Senegal','Serbia','Seychelles','Sierra Leone','Singapore','Slovakia','Slovenia','Somalia','South Africa','South Korea','South Sudan','Spain','Sri Lanka','Sudan','Suriname','Sweden','Switzerland','Syria',
  'Taiwan','Tajikistan','Tanzania','Thailand','Togo','Trinidad and Tobago','Tunisia','Turkey','Turkmenistan',
  'Uganda','Ukraine','United Arab Emirates','United Kingdom','United States','Uruguay','Uzbekistan',
  'Venezuela','Vietnam',
  'Yemen',
  'Zambia','Zimbabwe'
];



function ProfileForm() {
  const { user, profile, refresh, signOut } = useAuth();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [country, setCountry] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [counts, setCounts] = useState({ followers: 0, following: 0 });
  const [aErr, setAErr] = useState('');

  useEffect(() => {
    if (!profile) return;
    setName(profile.name || '');
    setUsername(profile.username || '');
    setBio(profile.bio || '');
    setCountry(profile.country || '');
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [a, b] = await Promise.all([
        supabase.rpc('author_stats', { p_author: user.id }),
        supabase.from('follows').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      ]);
      setCounts({ followers: a.data ? a.data.followers : 0, following: b.count || 0 });
    })();
  }, [user]);

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(e) {
    const f = e.target.files[0] || null;
    setErr(''); setOk('');
    if (f) {
      const problem = checkImage(f, 1);
      if (problem) { setErr(problem); e.target.value = ''; setFile(null); return; }
    }
    setFile(f);
  }

  async function save(e) {
    e.preventDefault();
    setErr(''); setOk('');
    const u = username.trim().toLowerCase();
    if (!name.trim()) { setErr('Enter your name.'); return; }
    if (!validUsername(u)) { setErr('Usernames use 3 to 24 letters, numbers or underscores.'); return; }
    setBusy(true);
    try {
      let avatar_url = profile.avatar_url || null;
      if (file) avatar_url = await uploadImage('avatars', user.id, file);
      const { error } = await supabase.from('profiles').update({
        name: name.trim(), username: u, bio: bio.trim() || null, country: country.trim() || null, avatar_url,
      }).eq('id', user.id);
      if (error) throw error;
      setFile(null);
      await refresh();
      setOk('Your profile has been updated.');
    } catch (e2) {
      setErr(e2 && e2.code === '23505' ? 'That username is taken. Try another.' : friendly(e2, 'We could not save your profile. Please try again.'));
    }
    setBusy(false);
  }

  async function becomeAuthor() {
    setAErr('');
    const { error } = await supabase.rpc('become_author');
    if (error) { setAErr(friendly(error)); return; }
    await refresh();
  }

  const isAuthor = profile.role === 'author' || profile.role === 'admin';

  return (
    <div className="stack narrow profile-page">
      <header className="profile-page-heading"><span className="profile-eyebrow">YOUR PALIXIA ACCOUNT</span><h1 className="h1">Profile</h1><p>Manage your identity, stories and account settings.</p></header>
      <div className="row profile-identity" style={{ flexWrap: 'nowrap', gap: '1.2rem' }}>
        <Avatar src={preview || profile.avatar_url} name={profile.name} size="5rem" />
        <dl className="facts profile-facts">
          <div><dt>Followers</dt><dd>{fmtNum(counts.followers)}</dd></div>
          <div><dt>Following</dt><dd>{fmtNum(counts.following)}</dd></div>
          <div><dt>Account</dt><dd style={{ textTransform: 'capitalize' }}>{profile.role}</dd></div>
        </dl>
      </div>


      <section className="card profile-wallet-card">
        <div className="profile-card-heading"><span className="profile-card-kicker">YOUR BALANCE</span><span className="profile-wallet-mark" aria-label="Sparks icon">✨</span></div>
        <h2 className="h2">My Sparks Wallet</h2>
        <p className="muted">Check your Sparks balance, top up when available and view your transaction history.</p>
        <Link className="btn" href="/sparks">Open Sparks Wallet</Link>
      </section>

      <form className="card profile-edit-card" onSubmit={save} noValidate>
        <div className="profile-section-heading">
          <span className="profile-card-kicker">ACCOUNT DETAILS</span>
          <h2 className="h2">Personal information</h2>
          <p className="muted">Keep your Palixia profile up to date.</p>
        </div>

        <div className="field">
          <label htmlFor="avatar">Profile picture</label>
          <div className="profile-photo-picker">
            <Avatar src={preview || profile.avatar_url} name={name || profile.name} size="4.5rem" />
            <div className="profile-photo-actions">
              <label className="profile-photo-button" htmlFor="avatar">Change photo</label>
              <input id="avatar" className="profile-file-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={pick} />
              <span className="fine">{file ? file.name : 'JPG, PNG or WebP · Up to 1 MB'}</span>
            </div>
          </div>
        </div>

        <div className="field">
          <label htmlFor="pname">Full name</label>
          <input id="pname" className="in" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" />
        </div>

        <div className="field">
          <label htmlFor="puser">Username</label>
          <div className="profile-username-input">
            <span aria-hidden="true">@</span>
            <input id="puser" className="in" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={24} autoCapitalize="none" autoComplete="username" spellCheck="false" />
          </div>
          <span className="fine">Your username is used for your public Palixia profile.</span>
        </div>

        <div className="field">
          <div className="profile-field-label-row"><label htmlFor="pbio">Bio</label><span className="profile-character-count">{bio.length}/500</span></div>
          <textarea id="pbio" className="in" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} placeholder="Tell readers a little about yourself." />
        </div>

        <div className="field">
          <label htmlFor="pcountry">Country <span className="profile-optional">(optional)</span></label>
          <input id="pcountry" className="in" list="palixia-country-options" value={country} onChange={(e) => setCountry(e.target.value)} maxLength={60} autoComplete="country-name" placeholder="Search or enter your country" />
          <datalist id="palixia-country-options">
            {COUNTRIES.map((item) => <option key={item} value={item} />)}
          </datalist>
        </div>

        {err && <p className="msg-err" role="alert">{err}</p>}
        {ok && <p className="msg-ok profile-save-success" role="status">{ok}</p>}
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving changes…' : 'Save changes'}</button>
      </form>

      <section id="author" className="card profile-tools-card">
        {isAuthor ? (
          <>
            <h2 className="h2">Author tools</h2>
            <p className="muted">Publish books, manage chapters and see how your stories are doing.</p>
            <div className="row">
              <Link className="btn" href="/dashboard">Author dashboard</Link>
              <Link className="btn ghost" href={'/author/' + profile.username}>View public page</Link>
            </div>
          </>
        ) : (
          <>
            <h2 className="h2">Become an author</h2>
            <p className="muted">Publish your own books on Palixia. It is free to start and your reader account stays the same.</p>
            {aErr && <p className="msg-err" role="alert">{aErr}</p>}
            <div><button type="button" className="btn" onClick={becomeAuthor}>Become an author</button></div>
          </>
        )}
      </section>

      {profile.role === 'admin' && (
        <section className="card profile-tools-card profile-admin-card">
          <span className="profile-card-kicker">PALIXIA MANAGEMENT</span><h2 className="h2">Administration</h2>
          <p className="muted">Manage Palixia and official verification badges.</p>
          <div><Link className="btn" href="/admin">Open Admin Dashboard</Link></div>
        </section>
      )}

      <div className="profile-signout-wrap"><button type="button" className="btn ghost profile-signout" onClick={signOut}>Sign out</button></div>
    </div>
  );
}

export default function ProfilePage() {
  return <Guard><ProfileForm /></Guard>;
}
