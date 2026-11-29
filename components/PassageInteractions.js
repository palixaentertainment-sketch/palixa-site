'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

const REACTIONS = ['❤️', '😂', '😭', '😮', '😍', '👏', '😢', '🔥'];

function hashText(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export default function PassageInteractions({ chapterId, contentHtml }) {
  const { user } = useAuth();
  const rootRef = useRef(null);
  const [active, setActive] = useState(null);
  const [selection, setSelection] = useState(null);
  const [reactionRows, setReactionRows] = useState([]);
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const loadInteractions = useCallback(async () => {
    const [reactionResult, commentResult] = await Promise.all([
      supabase.from('passage_reactions').select('passage_key,reaction,user_id').eq('chapter_id', chapterId),
      supabase.from('passage_comments').select('id,passage_key,quote,body,user_id,created_at').eq('chapter_id', chapterId).order('created_at', { ascending: true }).limit(300),
    ]);
    if (!reactionResult.error) setReactionRows(reactionResult.data || []);
    if (!commentResult.error) setComments(commentResult.data || []);
  }, [chapterId]);

  useEffect(() => { setActive(null); setSelection(null); setReactionRows([]); setComments([]); setNotice(''); loadInteractions(); }, [chapterId, loadInteractions]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll('[data-passage-controls]').forEach((node) => node.remove());
    const blocks = root.querySelectorAll('p, blockquote');
    blocks.forEach((block, index) => {
      const text = (block.textContent || '').trim();
      if (!text) return;
      const key = 'p-' + index + '-' + hashText(text);
      block.dataset.passageKey = key;
      const controls = document.createElement('div');
      controls.className = 'passage-inline-controls';
      controls.dataset.passageControls = 'true';
      controls.innerHTML = '<button type="button" class="passage-action" data-passage-action="open" data-passage-key="' + key + '">💬 <span>React or comment</span></button>';
      block.insertAdjacentElement('afterend', controls);
    });
  }, [contentHtml]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    function onClick(event) {
      const button = event.target.closest('[data-passage-action="open"]');
      if (!button || !root.contains(button)) return;
      setSelection(null);
      setActive({ key: button.dataset.passageKey, quote: '' });
      setNotice('');
    }
    function onMouseUp() {
      const selected = window.getSelection();
      const quote = selected ? selected.toString().trim() : '';
      if (!quote || quote.length < 2 || quote.length > 500) return;
      const anchor = selected.anchorNode && (selected.anchorNode.nodeType === 1 ? selected.anchorNode : selected.anchorNode.parentElement);
      const block = anchor && anchor.closest('[data-passage-key]');
      if (!block || !root.contains(block)) return;
      const range = selected.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      setSelection({ quote, key: block.dataset.passageKey + '-s-' + hashText(quote), top: Math.max(12, rect.bottom + window.scrollY + 8), left: Math.max(12, Math.min(window.innerWidth - 230, rect.left + window.scrollX)) });
    }
    root.addEventListener('click', onClick);
    root.addEventListener('mouseup', onMouseUp);
    return () => {
      root.removeEventListener('click', onClick);
      root.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  const current = active || selection;
  const currentReactions = useMemo(() => {
    if (!current) return [];
    return REACTIONS.map((emoji) => ({
      emoji,
      count: reactionRows.filter((row) => row.passage_key === current.key && row.reaction === emoji).length,
      mine: reactionRows.some((row) => row.passage_key === current.key && row.reaction === emoji && row.user_id === user?.id),
    })).filter((item) => item.count > 0 || REACTIONS.includes(item.emoji));
  }, [current, reactionRows, user]);

  const currentComments = current ? comments.filter((item) => item.passage_key === current.key && (item.quote || '') === (current.quote || '')) : [];

  async function react(emoji) {
    if (!user) { setNotice('Log in to react to a passage.'); return; }
    if (!current || busy) return;
    setBusy(true); setNotice('');
    const existing = reactionRows.find((row) => row.passage_key === current.key && row.user_id === user.id);
    let result;
    if (existing?.reaction === emoji) {
      result = await supabase.from('passage_reactions').delete().eq('chapter_id', chapterId).eq('passage_key', current.key).eq('user_id', user.id);
    } else {
      result = await supabase.from('passage_reactions').upsert({
        chapter_id: chapterId, passage_key: current.key, user_id: user.id, reaction: emoji,
      }, { onConflict: 'chapter_id,passage_key,user_id' });
    }
    if (result.error) setNotice('Could not save your reaction. Please try again.');
    else await loadInteractions();
    setBusy(false);
  }

  async function postComment(event) {
    event.preventDefault();
    if (!user) { setNotice('Log in to comment on a passage.'); return; }
    if (!current || !body.trim() || busy) return;
    setBusy(true); setNotice('');
    const { error } = await supabase.from('passage_comments').insert({
      chapter_id: chapterId, passage_key: current.key, quote: current.quote || null,
      body: body.trim(), user_id: user.id,
    });
    if (error) setNotice('Could not post your comment. Please try again.');
    else { setBody(''); await loadInteractions(); }
    setBusy(false);
  }

  return <>
    <div ref={rootRef} className="passage-content" dangerouslySetInnerHTML={{ __html: contentHtml }} />
    {selection && !active && <div className="passage-selection-pop" style={{ top: selection.top, left: selection.left }}>
      <button type="button" onClick={() => { setActive(selection); setSelection(null); }}>💬 React or comment</button>
      <button type="button" onClick={() => setSelection(null)} aria-label="Close">×</button>
    </div>}
    {active && <section className="passage-panel" aria-label="Passage reactions and comments">
      <div className="passage-panel-head">
        <div><b>{active.quote ? 'Selected sentence' : 'This passage'}</b>{active.quote && <blockquote>“{active.quote}”</blockquote>}</div>
        <button type="button" className="passage-close" onClick={() => setActive(null)} aria-label="Close passage discussion">×</button>
      </div>
      <div className="passage-reactions" aria-label="Emoji reactions">
        {currentReactions.map((item) => <button type="button" key={item.emoji} className={item.mine ? 'is-mine' : ''} aria-pressed={item.mine} disabled={busy} onClick={() => react(item.emoji)}>{item.emoji}<span>{item.count || ''}</span></button>)}
      </div>
      {currentComments.length > 0 && <ul className="passage-comments">{currentComments.map((item) => <li key={item.id}><p>{item.body}</p><small>{new Date(item.created_at).toLocaleDateString()}</small></li>)}</ul>}
      {user ? <form className="passage-comment-form" onSubmit={postComment}>
        <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={1000} rows={2} placeholder="Add a comment about this part…" aria-label="Comment on this passage" />
        <button className="btn small" disabled={busy || !body.trim()}>{busy ? 'Posting…' : 'Comment'}</button>
      </form> : <p className="fine"><Link className="linkbtn" href={'/login?next=' + encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : '/')}>Log in</Link> to react or comment.</p>}
      {notice && <p className="fine" role="status">{notice}</p>}
    </section>}
  </>;
}
