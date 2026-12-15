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
  const [balance, setBalance] = useState(0);
  const [balanceVisible, setBalanceVisible] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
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
      const [a, b, wallet] = await Promise.all([
        supabase.rpc('author_stats', { p_author: user.id }),
        supabase.from('follows').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('reader_spark_balances').select('sparks_balance').eq('reader_id', user.id).maybeSingle(),
      ]);
      setCounts({ followers: a.data ? a.data.followers : 0, following: b.count || 0 });
      if (!wallet.error) setBalance(Number(wallet.data?.sparks_balance || 0));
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
    <main className="stack narrow profile-page profile-v2">
      <section className="profile-v2-hero">
        <div className="profile-v2-avatar"><Avatar src={preview || profile.avatar_url} name={profile.name} size="6.25rem" /></div>
        <h1>{profile.name || 'Your Palixia profile'}</h1>
        <div className="profile-v2-handle"><span>@{profile.username}</span><span className="profile-v2-role">{profile.role === 'admin' ? 'Admin' : isAuthor ? 'Author' : 'Reader'}</span></div>
        <p className="profile-v2-bio">{profile.bio || 'Welcome to your Palixia profile.'}</p>
      </section>
      <section className="profile-v2-stats" aria-label="Profile statistics">
        <div><strong>{fmtNum(counts.followers)}</strong><span>Followers</span></div><span className="profile-v2-stat-divider" aria-hidden="true" /><div><strong>{fmtNum(counts.following)}</strong><span>Following</span></div>
      </section>
      <section className="profile-v2-wallet">
        <div className="profile-v2-wallet-top"><span>Sparks Wallet</span>
          <button type="button" className="profile-v2-eye" onClick={() => setBalanceVisible((v) => !v)} aria-label={balanceVisible ? 'Hide balance' : 'Show balance'} aria-pressed={balanceVisible}>
            {balanceVisible ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.1 10.1 0 0 1 12 19C5.6 19 2 12 2 12a18.5 18.5 0 0 1 5.1-5.9M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="M2 2l20 20"/></svg>}
          </button>
        </div>
        <div className="profile-v2-amount-row"><strong>{balanceVisible ? fmtNum(balance) : '••••'}</strong><span>Sparks</span></div>
        <p>Private to your account</p>
        <div className="profile-v2-wallet-actions"><Link href="/sparks#packages">Top up</Link><Link href="/sparks#activity">History</Link></div>
      </section>
      <section className="profile-v2-group">
        <span className="profile-v2-group-label">Account</span>
        <div className="profile-v2-list">
          <button className="profile-v2-row" type="button" onClick={() => setInfoOpen((v) => !v)} aria-expanded={infoOpen} aria-controls="profile-personal-panel">
            <span className="profile-v2-row-icon" aria-hidden="true">◎</span><span className="profile-v2-row-copy"><strong>Personal information</strong><small>Name, username, bio, country</small></span><span className={'profile-v2-chevron' + (infoOpen ? ' is-open' : '')} aria-hidden="true">›</span>
          </button>
          {infoOpen && <form id="profile-personal-panel" className="profile-v2-panel" onSubmit={save} noValidate>
            <div className="field"><label htmlFor="avatar">Profile picture</label><div className="profile-photo-picker"><Avatar src={preview || profile.avatar_url} name={name || profile.name} size="4.5rem" /><div className="profile-photo-actions"><label className="profile-photo-button" htmlFor="avatar">Change photo</label><input id="avatar" className="profile-file-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={pick} /><span className="fine">{file ? file.name : 'JPG, PNG or WebP · Up to 1 MB'}</span></div></div></div>
            <div className="field"><label htmlFor="pname">Full name</label><input id="pname" className="in" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" /></div>
            <div className="field"><label htmlFor="puser">Username</label><div className="profile-username-input"><span aria-hidden="true">@</span><input id="puser" className="in" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={24} autoCapitalize="none" autoComplete="username" spellCheck="false" /></div><span className="fine">Used for your public Palixia profile.</span></div>
            <div className="field"><div className="profile-field-label-row"><label htmlFor="pbio">Bio</label><span className="profile-character-count">{bio.length}/500</span></div><textarea id="pbio" className="in" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} placeholder="Tell readers a little about yourself." /></div>
            <div className="field"><label htmlFor="pcountry">Country <span className="profile-optional">(optional)</span></label><input id="pcountry" className="in" list="palixia-country-options" value={country} onChange={(e) => setCountry(e.target.value)} maxLength={60} autoComplete="country-name" placeholder="Search or enter your country" /><datalist id="palixia-country-options">{COUNTRIES.map((item) => <option key={item} value={item} />)}</datalist></div>
            {err && <p className="msg-err" role="alert">{err}</p>}{ok && <p className="msg-ok profile-save-success" role="status">{ok}</p>}
            <button className="btn profile-v2-save" type="submit" disabled={busy}>{busy ? 'Saving changes…' : 'Save changes'}</button>
          </form>}
          {isAuthor ? <Link className="profile-v2-row" href="/dashboard"><span className="profile-v2-row-icon" aria-hidden="true">↗</span><span className="profile-v2-row-copy"><strong>Author dashboard</strong><small>Books, chapters and story stats</small></span><span className="profile-v2-chevron">›</span></Link> : <div className="profile-v2-row profile-v2-author-row"><span className="profile-v2-row-icon" aria-hidden="true">✎</span><span className="profile-v2-row-copy"><strong>Become an author</strong><small>Start publishing your own stories</small></span><button className="profile-v2-inline-action" type="button" onClick={becomeAuthor}>Join</button></div>}
          <Link className="profile-v2-row" href={'/author/' + profile.username}><span className="profile-v2-row-icon" aria-hidden="true">◎</span><span className="profile-v2-row-copy"><strong>View public page</strong><small>See what readers see</small></span><span className="profile-v2-chevron">›</span></Link>
          {aErr && <p className="msg-err profile-v2-inline-error" role="alert">{aErr}</p>}
        </div>
      </section>
      {profile.role === 'admin' && <section className="profile-v2-group"><span className="profile-v2-group-label">Management</span><div className="profile-v2-list"><Link className="profile-v2-row" href="/admin"><span className="profile-v2-row-icon" aria-hidden="true">⌘</span><span className="profile-v2-row-copy"><strong>Admin dashboard</strong><small>Manage Palixia and verification badges</small></span><span className="profile-v2-chevron">›</span></Link></div></section>}
      <button type="button" className="profile-v2-signout" onClick={signOut}>Sign out</button>
    </main>
  );
}

export default function ProfilePage() {
  return <Guard><ProfileForm /></Guard>;
}
