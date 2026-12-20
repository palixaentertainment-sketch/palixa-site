'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { supabase, configured } from '@/lib/supabase';
import Avatar from '@/components/Avatar';
import Logo from '@/components/Logo';
import NotificationsBell from '@/components/NotificationsBell';
import MessagesIcon from '@/components/MessagesIcon';
import ThemeToggle from '@/components/ThemeToggle';
import { openInstallApp } from '@/components/InstallAppPrompt';

// Cache the shared announcement so client-side navigation does not hit Supabase on every page.
const FRIDAY_CACHE_TTL = 60 * 1000;
let fridayCache = { data: null, expiresAt: 0, promise: null };

async function getFridayAnnouncement() {
  if (!configured) return null;
  if (fridayCache.expiresAt > Date.now()) return fridayCache.data;
  if (fridayCache.promise) return fridayCache.promise;

  fridayCache.promise = supabase.from('palixia_friday_hunts')
    .select('id,title,starts_at,ends_at,status')
    .eq('status', 'published')
    .gte('ends_at', new Date().toISOString())
    .order('starts_at', { ascending: true })
    .limit(1)
    .maybeSingle()
    .then(({ data }) => {
      fridayCache.data = data || null;
      fridayCache.expiresAt = Date.now() + FRIDAY_CACHE_TTL;
      return fridayCache.data;
    })
    .catch(() => {
      fridayCache.expiresAt = Date.now() + 15 * 1000;
      return fridayCache.data;
    })
    .finally(() => { fridayCache.promise = null; });

  return fridayCache.promise;
}

const LINKS = [
  ['/', 'Home'],
  ['/discover', 'Discover'],
  ['/community', 'Community'],
  ['/authors', 'Authors'],
  ['/about', 'About'],
];

export default function Header() {
  const { user, profile, loading, signOut } = useAuth();
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [q, setQ] = useState('');
  const [showInstall, setShowInstall] = useState(true);
  const [sparksBalance, setSparksBalance] = useState(null);

  useEffect(() => {
    const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: minimal-ui)').matches || window.navigator.standalone === true;
    const sync = () => setShowInstall(!standalone());
    sync();
    window.addEventListener('appinstalled', () => setShowInstall(false));
    const media = window.matchMedia('(display-mode: standalone)');
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);
  const [fridayAnnouncement, setFridayAnnouncement] = useState(null);

  useEffect(() => {
    let cancelled = false;
    if (!user) { setSparksBalance(null); return undefined; }
    supabase.from('reader_spark_balances').select('sparks_balance').eq('reader_id', user.id).maybeSingle()
      .then(({ data, error }) => {
        if (!cancelled) setSparksBalance(error ? 0 : Number(data?.sparks_balance || 0));
      })
      .catch(() => { if (!cancelled) setSparksBalance(0); });
    return () => { cancelled = true; };
  }, [user, pathname]);
  const isAuthor = profile && (profile.role === 'author' || profile.role === 'admin');
  const isAdmin = profile && profile.role === 'admin';

  useEffect(() => {
    let cancelled = false;
    getFridayAnnouncement().then((data) => {
      if (!cancelled) setFridayAnnouncement(data);
    });
    return () => { cancelled = true; };
  }, [pathname]);

  function search(e) {
    e.preventDefault();
    const t = q.trim();
    router.push(t ? '/discover?q=' + encodeURIComponent(t) : '/discover');
  }

  const huntStarts = fridayAnnouncement ? new Date(fridayAnnouncement.starts_at).getTime() : 0;
  const huntUpcoming = fridayAnnouncement && Date.now() < huntStarts;

  return (
    <header className="top">
      <div className="wrap">
        <Logo size="header" />
        <nav className="navlinks" aria-label="Main">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} aria-current={(href === '/' ? pathname === '/' : pathname.startsWith(href)) ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="topright">
          {showInstall && <button type="button" className="get-app-trigger get-app-desktop" onClick={openInstallApp} aria-label="Get the Palixia app">↓ Get the App</button>}
          <form className="hsearch" onSubmit={search} role="search">
            <label className="sr-only" htmlFor="hq">Search books, authors or genres</label>
            <input id="hq" type="search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
            <button type="submit" aria-label="Search">Go</button>
          </form>
          <ThemeToggle />
          {!loading && !user && (
            <div className="guestlinks">
              <Link className="btn ghost small" href="/login">Log in</Link>
              <Link className="btn small" href="/signup">Sign up</Link>
            </div>
          )}
          {!loading && user && (
            <>
              <NotificationsBell user={user} />
              <MessagesIcon user={user} />
              <Link className="authlinks linkbtn" href="/library">Library</Link>
              <Link className="authlinks linkbtn" href="/offline">Offline books</Link>
              {isAuthor && <Link className="authlinks linkbtn" href="/dashboard">Dashboard</Link>}
              {isAdmin && <Link className="authlinks linkbtn" href="/admin">Admin</Link>}
              <details className="pm-wrap" key={pathname}>
                <summary className="pm-trigger" aria-label="Account menu">
                  <Avatar src={profile && profile.avatar_url} name={profile ? profile.name : '?'} size="2.2rem" />
                </summary>
                <div className="profile-menu">
                  <div className="pm-user">
                    <div className="pm-avatar">
                      <Avatar src={profile && profile.avatar_url} name={profile ? profile.name : '?'} size="2.9rem" />
                    </div>
                    <div className="pm-identity">
                      <div className="pm-name">{profile?.name || 'Your account'}</div>
                      <div className="pm-handle">{profile?.username ? '@' + profile.username : user.email || ''}</div>
                    </div>
                  </div>

                  <div className="pm-balance">
                    <div>
                      <div className="pm-balance-label">Sparks balance</div>
                      <div className="pm-balance-amount">{sparksBalance === null ? '…' : sparksBalance.toLocaleString('en-NG')} <small>SPARKS</small></div>
                    </div>
                    <Link className="pm-topup" href="/sparks">Top up</Link>
                  </div>

                  <ul className="pm-group">
                    <li><Link className="pm-item" href="/profile"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.4 3.1-5 7-5s6.2 1.6 7 5"/></svg>My profile</Link></li>
                  </ul>

                  <ul className="pm-group">
                    <li><Link className="pm-item" href="/sparks"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 14.4 9l6.3 2.2-6.3 2.3-2.4 6.2-2.3-6.2-6.3-2.3L9.7 9 12 2.8Z"/></svg>My Sparks Wallet</Link></li>
                  </ul>

                  <ul className="pm-group">
                    <li><Link className="pm-item" href="/library"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/></svg>Library</Link></li>
                    <li><Link className="pm-item" href="/offline"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v18H5z"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>My Books · Offline</Link></li>
                    <li>{isAuthor ? <Link className="pm-item" href="/dashboard"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5m0 14h16M8 15l3-4 3 2 5-7"/></svg>Author dashboard</Link> : <Link className="pm-item" href="/profile#author"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Become an author</Link>}</li>
                  </ul>

                  <details className="pm-tools">
                    <summary className="pm-item">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 1.7-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.2h-2.4v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1L8 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H6.7v-2.4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L8 8.6l1.7-1.7.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.2h2.4v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.7 1.7-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2V14h-.2a1.7 1.7 0 0 0-1.5 1Z"/></svg>
                      More tools
                      <svg className="pm-trail pm-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
                    </summary>
                    <div className="pm-sub">
                      {showInstall && <button className="pm-item" type="button" onClick={openInstallApp}>Install Palixia App</button>}
                      {isAdmin && <Link className="pm-item" href="/admin">Admin dashboard</Link>}
                      {isAdmin && <Link className="pm-item" href="/admin/messages">Send Palixia Messages</Link>}
                      {isAdmin && <Link className="pm-item" href="/admin/fridays">Manage Palixia Fridays</Link>}
                      {isAdmin && <Link className="pm-item" href="/admin/newsletter">Palixia Newsletter</Link>}
                      {isAdmin && <Link className="pm-item" href="/admin/publisher-applications">Publisher applications</Link>}
                    </div>
                  </details>

                  <ul className="pm-group">
                    <li><button className="pm-item pm-item--danger" type="button" onClick={signOut}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg>Sign out</button></li>
                  </ul>
                </div>
              </details>
            </>
          )}
        </div>
      </div>
      {fridayAnnouncement && (
        <div className="fridays-site-announcement">
          <span className="fridays-announcement-mark" aria-hidden="true">✦</span>
          <span><b>{huntUpcoming ? 'Coming up on Palixia Fridays:' : 'Palixia Fridays is live:'}</b> {fridayAnnouncement.title}</span>
          <Link href="/fridays">{huntUpcoming ? 'Get ready' : 'Join the hunt'} <span aria-hidden="true">→</span></Link>
        </div>
      )}
    </header>
  );
}
