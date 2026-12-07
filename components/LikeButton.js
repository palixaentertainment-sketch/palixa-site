'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { fmtNum } from '@/lib/format';

export default function LikeButton({ kind, id, count = 0, authorId, className = '' }) {
  const { user } = useAuth();
  const table = kind === 'chapter' ? 'chapter_likes' : 'book_likes';
  const col = kind === 'chapter' ? 'chapter_id' : 'book_id';
  const [liked, setLiked] = useState(false);
  const [total, setTotal] = useState(count || 0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { setTotal(count || 0); }, [count, id]);
  useEffect(() => {
    setLiked(false);
    if (!user || !id) return;
    let active = true;
    supabase.from(table).select(col).eq('user_id', user.id).eq(col, id).maybeSingle()
      .then(({ data }) => { if (active) setLiked(Boolean(data)); });
    return () => { active = false; };
  }, [user, id, table, col]);
  async function toggle() {
    if (!user) { setMsg('Log in to like this.'); return; }
    if (busy) return;
    setBusy(true); setMsg('');
    const result = liked
      ? await supabase.from(table).delete().eq('user_id', user.id).eq(col, id)
      : await supabase.from(table).insert({ user_id: user.id, [col]: id });
    if (result.error) {
      setMsg(result.error.code === '23505' ? 'You have already liked this.' : 'Could not save your like. Please try again.');
    } else {
      setLiked(!liked);
      setTotal((n) => Math.max(0, n + (liked ? -1 : 1)));
    }
    setBusy(false);
  }
  if (user && authorId && user.id === authorId) {
    return <span className="fine">{total ? fmtNum(total) + (total === 1 ? ' like' : ' likes') : ''}</span>;
  }
  return <span className="likewrap">
    <button type="button" className={(className || 'btn ghost') + (liked ? ' on' : '')} style={{ width: '100%', height: '100%' }} aria-pressed={liked} onClick={toggle} disabled={busy}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill={liked ? '#e11d48' : 'none'} stroke={liked ? '#e11d48' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><span>{liked ? 'Liked' : 'Like'}{total ? ' · ' + fmtNum(total) : ''}</span>
    </button>
    {msg && <span className="msg-err" role="alert">{msg} {!user && <Link className="linkbtn" href={'/login?next=' + (typeof window !== 'undefined' ? encodeURIComponent(window.location.pathname) : '/')}>Log in</Link>}</span>}
  </span>;
}
