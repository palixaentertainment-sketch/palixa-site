'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import Guard from '@/components/Guard';

function CommunityLikeManager() {
  const [posts, setPosts] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    const { data, error: queryError } = await supabase
      .from('community_posts')
      .select('id,body,status,created_at,profiles!community_posts_user_id_fkey(name,username),community_likes(user_id),community_like_adjustments(adjustment_count)')
      .order('created_at', { ascending: false }).limit(200);
    if (queryError) {
      setError('Community like management needs its database setup. Run supabase/community_like_adjustments.sql in the Supabase SQL Editor, then refresh. Details: ' + queryError.message);
      setPosts([]);
    } else {
      const rows = (data || []).map(p => ({
        ...p,
        realLikes: (p.community_likes || []).length,
        adjustment: Number((Array.isArray(p.community_like_adjustments) ? p.community_like_adjustments[0] : p.community_like_adjustments)?.adjustment_count || 0),
      }));
      setPosts(rows);
      setDrafts(Object.fromEntries(rows.map(p => [p.id, String(p.adjustment)])));
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save(post) {
    const value = Number(String(drafts[post.id] ?? '').trim());
    if (!Number.isSafeInteger(value) || value < 0 || value > 1000000) {
      setError('Enter a whole number between 0 and 1,000,000.'); return;
    }
    setBusyId(post.id); setError(''); setMessage('');
    const { error: saveError } = await supabase.rpc('admin_set_community_like_adjustment', {
      p_post_id: post.id, p_adjustment_count: value,
    });
    if (saveError) setError('Could not update this post. ' + saveError.message);
    else { setMessage('Displayed like adjustment saved.'); await load(); }
    setBusyId('');
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter(p => !q || [p.body,p.profiles?.name,p.profiles?.username].some(v => String(v || '').toLowerCase().includes(q)));
  }, [posts, search]);

  return <div className="stack">
    <Link className="linkbtn" href="/admin">← Admin dashboard</Link>
    <div className="stack">
      <p className="mono">COMMUNITY MANAGEMENT</p>
      <h1 className="h1">Community like adjustments</h1>
      <p className="muted">Set an additional displayed like count for a post. These are separate from genuine member likes and do not create user accounts or like records.</p>
    </div>
    {error && <p className="msg-err" role="alert">{error}</p>}
    {message && <p className="msg-ok" role="status">{message}</p>}
    <div className="field"><label htmlFor="community-like-search">Find a post</label><input id="community-like-search" className="in" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search post text, author or username" /></div>
    <div className="row between"><span className="fine">{filtered.length} posts shown</span><button className="btn ghost small" type="button" onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Refresh posts'}</button></div>
    {loading ? <p className="muted">Loading community posts…</p> : filtered.length === 0 ? <p className="fine">No matching posts found.</p> : filtered.map(post => (
      <article key={post.id} className="panel stack" style={{ padding: '1rem', border: '1px solid var(--line)', borderRadius: '.8rem' }}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div className="stack" style={{ gap: '.2rem', minWidth: 0 }}>
            <b>{post.profiles?.name || 'Community member'} <span className="fine">@{post.profiles?.username || 'reader'}</span></b>
            <span className="fine">{new Date(post.created_at).toLocaleString()} · {post.status}</span>
          </div>
          <span className="badge">{post.status === 'visible' ? 'Visible' : 'Hidden'}</span>
        </div>
        <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{post.body}</p>
        <div className="stats">
          <div className="stat"><span className="mono">Real likes</span><b>{post.realLikes}</b></div>
          <div className="stat"><span className="mono">Added likes</span><b>{post.adjustment}</b></div>
          <div className="stat"><span className="mono">Displayed total</span><b>{post.realLikes + post.adjustment}</b></div>
        </div>
        <div className="field">
          <label htmlFor={'adjustment-' + post.id}>Additional displayed likes</label>
          <input id={'adjustment-' + post.id} className="in" type="number" min="0" max="1000000" step="1" inputMode="numeric" value={drafts[post.id] ?? '0'} onChange={e => setDrafts(old => ({ ...old, [post.id]: e.target.value }))} />
        </div>
        <div className="row"><button className="btn small" type="button" disabled={busyId === post.id} onClick={() => save(post)}>{busyId === post.id ? 'Saving…' : 'Save adjustment'}</button></div>
      </article>
    ))}
  </div>;
}

export default function AdminCommunityLikesPage() {
  return <Guard roles={['admin']}><CommunityLikeManager /></Guard>;
}
