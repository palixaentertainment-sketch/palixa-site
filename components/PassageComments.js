'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

function ago(value) {
  const date = new Date(value);
  const seconds = Math.max(0, (Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function makePassageKey(quote, prefix, suffix) {
  const source = [prefix.slice(-80), quote, suffix.slice(0, 80)].join('|').toLowerCase().replace(/\s+/g, ' ').trim();
  let hash = 2166136261;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return 'p-' + (hash >>> 0).toString(16).padStart(8, '0');
}

export default function PassageComments({ chapterId, authorId, children }) {
  const { user } = useAuth();
  const [selection, setSelection] = useState(null);
  const [rows, setRows] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.from('passage_comments')
      .select('id,chapter_id,passage_key,quote,prefix,suffix,body,user_id,parent_id,created_at')
      .eq('chapter_id', chapterId).order('created_at', { ascending: true }).limit(200);
    if (loadError) { setError('Could not load passage comments.'); return; }
    const comments = data || [];
    setRows(comments);
    const ids = [...new Set(comments.map((item) => item.user_id))];
    if (ids.length) {
      const { data: people } = await supabase.from('profiles').select('id,name,username').in('id', ids);
      setProfiles(Object.fromEntries((people || []).map((person) => [person.id, person])));
    } else setProfiles({});
  }, [chapterId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let frame = 0;
    function readSelection() {
      const selected = window.getSelection();
      const quote = selected?.toString().trim();
      if (!quote || quote.length < 3 || quote.length > 500) return;
      const wrapper = document.querySelector('[data-passage-reader="' + chapterId + '"]');
      const root = wrapper?.querySelector('.passage-reader-content');
      if (!root || !selected.anchorNode || !root.contains(selected.anchorNode)) return;
      const fullText = root.textContent || '';
      const start = fullText.indexOf(quote);
      const prefix = start > -1 ? fullText.slice(Math.max(0, start - 80), start) : '';
      const suffix = start > -1 ? fullText.slice(start + quote.length, start + quote.length + 80) : '';
      setSelection({ quote, prefix, suffix, passageKey: makePassageKey(quote, prefix, suffix) });
      setReplyTo(null);
      setError('');
    }
    // Android updates the selected text after touchend. selectionchange catches
    // the final selection once the browser has finished moving its handles.
    function scheduleRead() {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(readSelection);
    }
    document.addEventListener('selectionchange', scheduleRead);
    document.addEventListener('mouseup', scheduleRead);
    document.addEventListener('touchend', scheduleRead);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener('selectionchange', scheduleRead);
      document.removeEventListener('mouseup', scheduleRead);
      document.removeEventListener('touchend', scheduleRead);
    };
  }, [chapterId]);

  async function submit(event) {
    event.preventDefault();
    if (!user) { setError('Log in to comment on a passage.'); return; }
    if (!body.trim()) { setError('Write a comment first.'); return; }
    const target = replyTo || selection;
    if (!target) { setError('Select a passage before commenting.'); return; }
    setBusy(true); setError('');
    const payload = {
      chapter_id: chapterId,
      user_id: user.id,
      parent_id: replyTo?.id || null,
      passage_key: target.passage_key || target.passageKey,
      quote: target.quote || '',
      prefix: target.prefix || '',
      suffix: target.suffix || '',
      body: body.trim(),
    };
    const { error: saveError } = await supabase.from('passage_comments').insert(payload);
    setBusy(false);
    if (saveError) { setError('Your comment could not be saved. Please try again.'); return; }
    setBody(''); setReplyTo(null); setSelection(null); setOpen(true);
    window.getSelection()?.removeAllRanges();
    await load();
  }

  const roots = rows.filter((item) => !item.parent_id);
  const replies = (id) => rows.filter((item) => item.parent_id === id);

  return <div className="passage-comments" data-passage-reader={chapterId}>
    {children}
    {selection && !open && (
      <div className="passage-selection-action">
        <span>Passage selected</span>
        <button type="button" onClick={() => { if (!user) { setError('Log in to comment on a passage.'); setOpen(true); } else setOpen(true); }}>Comment</button>
        <button type="button" aria-label="Dismiss selection" onClick={() => setSelection(null)}>×</button>
      </div>
    )}
    <button className="passage-discussions-toggle" type="button" onClick={() => setOpen(true)}>
      <span>Passage discussions</span><span>{rows.length}</span>
    </button>
    {open && <div className="passage-sheet-backdrop" role="presentation" onClick={() => setOpen(false)}>
      <section className="passage-sheet" role="dialog" aria-modal="true" aria-label="Passage discussions" onClick={(event) => event.stopPropagation()}>
        <div className="passage-sheet-grab" />
        <header><div><span>CHAPTER DISCUSSION</span><h2>Passage comments</h2></div><button type="button" aria-label="Close" onClick={() => setOpen(false)}>×</button></header>
        {selection && <blockquote className="passage-quote">{selection.quote}</blockquote>}
        {replyTo && <p className="passage-replying">Replying to a comment on this passage <button type="button" onClick={() => setReplyTo(null)}>Cancel</button></p>}
        {selection && !replyTo && <form className="passage-composer" onSubmit={submit}>
          <textarea aria-label="Write a passage comment" value={body} onChange={(event) => setBody(event.target.value)} maxLength={1000} placeholder="What would you like to say about this passage?" />
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={busy || !body.trim()}>{busy ? 'Posting…' : 'Post comment'}</button>
        </form>}
        {!user && <p className="passage-login">Log in to join the discussion.</p>}
        <div className="passage-comment-list">
          {roots.map((item) => <article key={item.id} className="passage-comment">
            <blockquote>{item.quote}</blockquote>
            <p className="passage-comment-meta"><b>{profiles[item.user_id]?.name || profiles[item.user_id]?.username || 'Reader'}</b>{item.user_id === authorId && <span>Author</span>} · {ago(item.created_at)}</p>
            <p>{item.body}</p>
            {user && <button type="button" onClick={() => { setReplyTo(item); setSelection(null); setBody(''); }}>Reply</button>}
            {replies(item.id).map((reply) => <div className="passage-reply" key={reply.id}><b>{profiles[reply.user_id]?.name || profiles[reply.user_id]?.username || 'Reader'}</b><p>{reply.body}</p></div>)}
          </article>)}
          {roots.length === 0 && <p className="passage-empty">No passage comments yet. Select a line or paragraph to start a discussion.</p>}
        </div>
        {replyTo && <form className="passage-composer" onSubmit={submit}>
          <textarea aria-label="Write a reply" value={body} onChange={(event) => setBody(event.target.value)} maxLength={1000} placeholder="Write a reply…" />
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={busy || !body.trim()}>{busy ? 'Posting…' : 'Post reply'}</button>
        </form>}
      </section>
    </div>}
    {error && !open && <p className="passage-inline-error" role="alert">{error}</p>}
  </div>;
}
