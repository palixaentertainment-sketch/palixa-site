'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import Avatar from '@/components/Avatar';
import './AccountMenu.css';

const paths = {
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  zap: 'M13 2 3 14h9l-1 8 10-12h-9l1-8z',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20 M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
  pen: 'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  send: 'M22 2 11 13 M22 2l-7 20-4-9-9-4 20-7z',
  calendar: 'M3 4h18v18H3z M16 2v4 M8 2v4 M3 10h18',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 6l-10 7L2 6',
  phone: 'M5 2h14v20H5z M12 18h.01',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
  chevron: 'm6 9 6 6 6-6',
};

function Icon({ name, className = '' }) {
  return <svg className={`pm-icon ${className}`} viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export default function AccountMenu({ profile, signOut, showInstall, onInstall }) {
  const { user } = useAuth();
  const [balance, setBalance] = useState(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setBalance(null);
      return () => { active = false; };
    }
    supabase.from('reader_spark_balances')
      .select('sparks_balance')
      .eq('reader_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (active) setBalance(error ? 0 : Number(data?.sparks_balance || 0));
      })
      .catch(() => { if (active) setBalance(0); });
    return () => { active = false; };
  }, [user]);

  const name = profile?.name || profile?.username || 'Palixia reader';
  const username = profile?.username ? '@' + profile.username : user?.email || '';
  const avatar = profile?.avatar_url && !/(?:palixia[-_]?logo|brand|icon-512|favicon)/i.test(profile.avatar_url)
    ? profile.avatar_url
    : null;
  const displayBalance = balance === null ? '…' : balance.toLocaleString('en-NG');
  const admin = profile?.role === 'admin';
  const author = profile?.role === 'author' || admin;

  function closeMenuOnAction(event) {
    if (event.target.closest('a,button')) {
      const menu = event.currentTarget.closest('details.pm-wrap');
      if (menu) menu.open = false;
    }
  }

  return (
    <details className="pm-wrap">
      <summary className="pm-trigger" aria-label="Open account menu">
        <Avatar src={avatar} name={name} size="2.2rem" />
      </summary>
      <div className="profile-menu" onClick={closeMenuOnAction}>
        <div className="pm-user">
          <div className="pm-avatar"><Avatar src={avatar} name={name} size="2.9rem" /></div>
          <div className="pm-identity">
            <p className="pm-name">{name}</p>
            <p className="pm-handle">{username}</p>
          </div>
        </div>

        <div className="pm-balance">
          <div>
            <p className="pm-balance-label">Sparks balance</p>
            <p className="pm-balance-amount">{displayBalance} <small>SPARKS</small></p>
          </div>
          <Link className="pm-topup" href="/sparks">Top up</Link>
        </div>

        <ul className="pm-group">
          <li><Link className="pm-item" href="/profile"><Icon name="user" />My profile</Link></li>
        </ul>

        <ul className="pm-group">
          <li><Link className="pm-item" href="/sparks"><Icon name="zap" />My Sparks Wallet</Link></li>
        </ul>

        <ul className="pm-group">
          <li><Link className="pm-item" href="/library"><Icon name="book" />Library</Link></li>
          <li><Link className="pm-item" href="/offline"><Icon name="download" />My Books · Offline</Link></li>
          <li>
            {author
              ? <Link className="pm-item" href="/dashboard"><Icon name="pen" />Author dashboard</Link>
              : <Link className="pm-item" href="/profile#author"><Icon name="pen" />Become an author</Link>}
          </li>
        </ul>

        <details className="pm-tools">
          <summary className="pm-item">
            <Icon name="shield" />
            More tools
            <Icon name="chevron" className="pm-trail pm-chevron" />
          </summary>
          <div className="pm-sub">
            {showInstall && <button className="pm-item" type="button" onClick={onInstall}><Icon name="phone" />Install Palixia App</button>}
            {admin && <Link className="pm-item" href="/admin"><Icon name="shield" />Admin dashboard</Link>}
            {admin && <Link className="pm-item" href="/admin/messages"><Icon name="send" />Send Palixia Messages</Link>}
            {admin && <Link className="pm-item" href="/admin/fridays"><Icon name="calendar" />Manage Palixia Fridays</Link>}
            {admin && <Link className="pm-item" href="/admin/newsletter"><Icon name="mail" />Palixia Newsletter</Link>}
            {admin && <Link className="pm-item" href="/admin/publisher-applications"><Icon name="mail" />Publisher applications</Link>}
          </div>
        </details>

        <ul className="pm-group">
          <li><button className="pm-item pm-item--danger" type="button" onClick={signOut}><Icon name="logout" />Sign out</button></li>
        </ul>
      </div>
    </details>
  );
}
