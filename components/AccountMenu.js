'use client';

import Link from 'next/link';
import Avatar from '@/components/Avatar';
import './AccountMenu.css';

function MenuIcon({ children }) {
  return <span className="px-menu-icon" aria-hidden="true">{children}</span>;
}

export default function AccountMenu({ profile, signOut, showInstall, onInstall }) {
  const role = profile?.role === 'admin' ? 'Admin' : profile?.role === 'author' ? 'Author' : 'Reader';
  const name = profile?.name || 'Your account';
  const avatar = profile?.avatar_url && !/(?:palixia[-_]?logo|\/brand\/|icon-512|favicon)/i.test(profile.avatar_url)
    ? profile.avatar_url : null;

  return (
    <details className="px-account-menu">
      <summary aria-label="Open account menu" title="Account menu">
        <Avatar src={avatar} name={name} size="2.2rem" />
      </summary>
      <div className="px-account-pop">
        <div className="px-account-head">
          <Avatar src={avatar} name={name} size="2.5rem" />
          <div className="px-account-identity">
            <strong>{name}</strong>
            {profile?.username && <span>@{profile.username}</span>}
          </div>
          <span className="px-account-role">{role}</span>
        </div>

        <div className="px-account-grid">
          <Link href="/profile"><MenuIcon>♙</MenuIcon><span>Profile</span></Link>
          <Link href="/library"><MenuIcon>▤</MenuIcon><span>Library</span></Link>
        </div>

        <div className="px-account-links">
          <Link className="px-wallet-link" href="/sparks"><MenuIcon>ϟ</MenuIcon><span>My Sparks wallet</span><em>Wallet</em></Link>
          <Link href="/offline"><MenuIcon>⇩</MenuIcon><span>My books, offline</span></Link>
          {profile?.role === 'author' || profile?.role === 'admin'
            ? <Link href="/dashboard"><MenuIcon>✎</MenuIcon><span>Author dashboard</span><b aria-hidden="true">›</b></Link>
            : <Link href="/profile#author"><MenuIcon>✎</MenuIcon><span>Become an author</span><b aria-hidden="true">›</b></Link>}
          {showInstall && <button type="button" onClick={onInstall}><MenuIcon>▣</MenuIcon><span>Install Palixia app</span></button>}
          <button className="px-account-signout" type="button" onClick={signOut}><MenuIcon>⇥</MenuIcon><span>Sign out</span></button>
        </div>
      </div>
    </details>
  );
}
