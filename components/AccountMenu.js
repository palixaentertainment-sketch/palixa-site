'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import Avatar from '@/components/Avatar';
import './AccountMenu.css';

const paths = {
 user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
 phone:'M5 2h14v20H5z M12 18h.01', zap:'M13 2 3 14h9l-1 8 10-12h-9l1-8z',
 book:'M4 19.5A2.5 2.5 0 0 1 6.5 17H20 M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',
 download:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
 pen:'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z',
 shield:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
 send:'M22 2 11 13 M22 2l-7 20-4-9-9-4 20-7z',
 calendar:'M3 4h18v18H3z M16 2v4 M8 2v4 M3 10h18',
 mail:'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 6l-10 7L2 6',
 logout:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
 chevron:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6'
};
function I({name,className=''}) { return <svg className={'px-menu-icon '+className} viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]}/></svg>; }

export default function AccountMenu({profile,signOut,showInstall,onInstall}) {
 const {user}=useAuth();
 const [balance,setBalance]=useState(null);
 useEffect(()=>{let active=true;if(!user){setBalance(null);return()=>{active=false;};}supabase.from('reader_spark_balances').select('sparks_balance').eq('reader_id',user.id).maybeSingle().then(({data,error})=>{if(active&&!error)setBalance(Number(data?.sparks_balance||0));});return()=>{active=false;};},[user]);
 const name=profile?.name||profile?.username||'Palixia reader';
 const username=profile?.username?'@'+profile.username:'@palixia';
 const avatar=profile?.avatar_url&&!/(?:palixia[-_]?logo|brand|icon-512|favicon)/i.test(profile.avatar_url)?profile.avatar_url:null;
 const displayBalance=balance===null?'…':balance.toLocaleString('en-NG');
 const closeMenuOnAction=(event)=>{if(event.target.closest('a,button')){const menu=event.currentTarget.closest('details.px-account-menu');if(menu)menu.open=false;}};
 const admin=profile?.role==='admin';
 const author=profile?.role==='author'||admin;
 return <details className="px-account-menu">
  <summary aria-label="Open account menu"><Avatar src={avatar} name={name} size="2.2rem"/></summary>
  <div className="px-menu" onClick={closeMenuOnAction}>
   <div className="px-top"><Avatar src={avatar} name={name} size="2.5rem"/><div><p className="px-n">{name}</p><p className="px-u">{username}</p></div></div>
   <Link className="px-wal" href="/sparks"><I name="zap" className="px-wallet-icon"/><div className="px-wallet-copy"><b>{displayBalance}</b> <span>Sparks</span></div><em>Top up</em></Link>
   <div className="px-tiles">
    <Link className="px-tile" href="/profile"><I name="user" className="a1"/>Profile</Link>
    <Link className="px-tile" href="/library"><I name="book" className="a2"/>Library</Link>
    <Link className="px-tile" href="/offline"><I name="download" className="a3"/>Offline</Link>
   </div>
   <Link className="px-row px-feat" href={author?'/dashboard':'/profile#author'}><I name="pen" className="a4"/><span>{author?'Author dashboard':'Become an author'}</span><I name="right" className="px-right-icon"/></Link>
   {admin&&<details className="px-more-tools"><summary className="px-row"><I name="shield"/><span>More tools</span><I name="chevron" className="px-chev"/></summary><div className="px-sub">
    <Link href="/admin"><I name="shield"/>Admin dashboard</Link><Link href="/admin/messages"><I name="send"/>Send Palixia Messages</Link><Link href="/admin/fridays"><I name="calendar"/>Manage Palixia Fridays</Link><Link href="/admin/newsletter"><I name="mail"/>Palixia Newsletter</Link>
   </div></details>}
   {showInstall&&<button className="px-row px-install" type="button" onClick={onInstall}><I name="phone"/><span>Install Palixia App</span></button>}
   <button className="px-out" type="button" onClick={signOut}><I name="logout"/>Sign out</button>
  </div>
 </details>;
}
