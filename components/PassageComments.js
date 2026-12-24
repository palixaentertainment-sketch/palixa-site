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

export default function PassageComments({ chapterId, authorId, children }) {
  const { user } = useAuth();
  const [selection, setSelection] = useState(null);
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.from('passage_comments')
      .select('id,user_id,parent_id,quote,prefix,suffix,body,created_at,profiles(name,username)')
      .eq('chapter_id', chapterId).order('created_at', { ascending: true }).limit(200);
    if (!loadError) setRows(data || []);
  }, [chapterId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    function readSelection() {
      const selected = window.getSelection();
      const quote = selected?.toString().trim();
      if (!quote || quote.length < 3 || quote.length > 1000) return;
      const root = document.querySelector('[data-passage-reader="' + chapterId + '"]');
      if (!root || !selected.anchorNode || !root.contains(selected.anchorNode)) return;
      const fullText = root.textContent || '';
      const start = fullText.indexOf(quote);
      const prefix = start > -1 ? fullText.slice(Math.max(0, start - 80), start) : '';
      const suffix = start > -1 ? fullText.slice(start + quote.length, start + quote.length + 80) : '';
      setSelection({ quote, prefix, suffix });
      setError('');
    }
    document.addEventListener('mouseup', readSelection);
    document.addEventListener('touchend', readSelection);
    return () => {
      document.removeEventListener('mouseup', readSelection);
      document.removeEventListener('touchend', readSelection);
    };
  }, [chapterId]);

  async function submit(event) {
    event.preventDefault();
    if (!user) { setError('Log in to comment on a passage.'); return; }
    if (!body.trim()) { setError('Write a comment first.'); return; }
    setBusy(true); setError('');
    const payload = {
      chapter_id: chapterId, user_id: user.id, parent_id: replyTo?.id || null,
      quote: replyTo?.quote || selection?.quote,
      prefix: replyTo?.prefix || selection?.prefix || '',
      suffix: replyTo?.suffix || selection?.suffix || '',
      body: body.trim(),
    };
    const { error: saveError } = await supabase.from('passage_comments').insert(payload);
    setBusy(false);
    if (saveError) { setError('Your comment could not be saved. Please try again.'); return; }
    setBody(''); setReplyTo(null); setSelection(null); setOpen(true); window.getSelection()?.removeAllRanges();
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
            <p className="passage-comment-meta"><b>{item.profiles?.name || 'Reader'}</b>{item.user_id === authorId && <span>Author</span>} · {ago(item.created_at)}</p>
            <p>{item.body}</p>
            {user && <button type="button" onClick={() => { setReplyTo(item); setSelection(null); setBody(''); }}>Reply</button>}
            {replies(item.id).map((reply) => <div className="passage-reply" key={reply.id}><b>{reply.profiles?.name || 'Reader'}</b><p>{reply.body}</p></div>)}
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
