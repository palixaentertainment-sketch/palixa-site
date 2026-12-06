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
  const profileAvatar = profile?.avatar_url && !/(?:palixia[-_]?logo|\/brand\/|icon-512|favicon)/i.test(profile.avatar_url) ? profile.avatar_url : null;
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
              <details className="menu" key={pathname}>
                <summary aria-label="Account menu"><Avatar src={profileAvatar} name={profile ? profile.name : '?'} size="2.2rem" /></summary>
                <div className="pop">
                  <div className="who"><b>{profile ? profile.name : 'Your account'}</b><span className="fine">{profile ? '@' + profile.username : ''}</span></div>
                  <Link href="/profile">Profile</Link>
                  {showInstall && <button type="button" onClick={openInstallApp}>Install Palixia App</button>}
                  <Link href="/sparks">My Sparks Wallet</Link>
                  <Link href="/library">Library</Link>
                  <Link href="/offline">My Books · Offline</Link>
                  {isAuthor ? <Link href="/dashboard">Author dashboard</Link> : <Link href="/profile#author">Become an author</Link>}
                  {isAdmin && <Link href="/admin">Admin dashboard</Link>}
                  {isAdmin && <Link href="/admin/messages">Send Palixia Messages</Link>}
                  {isAdmin && <Link href="/admin/fridays">Manage Palixia Fridays</Link>}
                  {isAdmin && <Link href="/admin/newsletter">Palixia Newsletter</Link>}
                  <button type="button" onClick={signOut}>Sign out</button>
                </div>
              </details>
            </>
          )}
        </div>
      </div>
      {fridayAnnouncement && (
        <div className="fridays-site-announcement">
          <span className="fridays-announcement-mark" aria-hidden="true"></span>
          <span><b>{huntUpcoming ? 'Coming up on Palixia Fridays:' : 'Palixia Fridays is live:'}</b> {fridayAnnouncement.title}</span>
          <Link href="/fridays">{huntUpcoming ? 'Get ready' : 'Join the hunt'} <span aria-hidden="true">→</span></Link>
        </div>
      )}
    </header>
  );
}
