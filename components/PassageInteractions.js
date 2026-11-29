'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

const REACTION = '💜';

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
      supabase.from('passage_reactions').select('passage_key,user_id').eq('chapter_id', chapterId),
      supabase.from('passage_comments').select('id,passage_key,quote,body,user_id,created_at').eq('chapter_id', chapterId).order('created_at', { ascending: true }).limit(300),
    ]);
    if (!reactionResult.error) setReactionRows(reactionResult.data || []);
    if (!commentResult.error) setComments(commentResult.data || []);
  }, [chapterId]);

  useEffect(() => {
    setActive(null);
    setSelection(null);
    setReactionRows([]);
    setComments([]);
    setNotice('');
    loadInteractions();
  }, [chapterId, loadInteractions]);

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
      controls.innerHTML =
        '<button type="button" class="passage-reaction-trigger" data-passage-action="react" data-passage-key="' + key + '" aria-label="React with a purple heart" title="Send a little love">' +
          '<span aria-hidden="true">💜</span><span class="passage-count" data-reaction-count="' + key + '">0</span>' +
        '</button>' +
        '<button type="button" class="passage-comment-trigger" data-passage-action="open" data-passage-key="' + key + '" aria-label="Comment on this paragraph" title="Comment on this paragraph">' +
          '<span aria-hidden="true">💬</span><span class="passage-count" data-comment-count="' + key + '">0</span>' +
        '</button>';
      block.insertAdjacentElement('afterend', controls);
    });
  }, [contentHtml]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    function onClick(event) {
      const button = event.target.closest('[data-passage-action]');
      if (!button || !root.contains(button)) return;
      const key = button.dataset.passageKey;
      if (button.dataset.passageAction === 'react') {
        toggleReaction(key);
      } else {
        setSelection(null);
        setActive({ key, quote: '' });
        setNotice('');
      }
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
      setSelection({
        quote,
        key: block.dataset.passageKey + '-s-' + hashText(quote),
        top: Math.max(12, rect.bottom + window.scrollY + 8),
        left: Math.max(12, Math.min(window.innerWidth - 230, rect.left + window.scrollX)),
      });
    }
    root.addEventListener('click', onClick);
    root.addEventListener('mouseup', onMouseUp);
    return () => {
      root.removeEventListener('click', onClick);
      root.removeEventListener('mouseup', onMouseUp);
    };
    // The delegated handler calls the latest render's function through this effect.
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll('[data-reaction-count]').forEach((node) => {
      const key = node.dataset.reactionCount;
      node.textContent = String(reactionRows.filter((row) => row.passage_key === key).length);
    });
    root.querySelectorAll('[data-comment-count]').forEach((node) => {
      const key = node.dataset.commentCount;
      node.textContent = String(comments.filter((item) => item.passage_key === key).length);
    });
    root.querySelectorAll('[data-passage-action="react"]').forEach((button) => {
      const mine = reactionRows.some((row) => row.passage_key === button.dataset.passageKey && row.user_id === user?.id);
      button.classList.toggle('is-mine', mine);
      button.setAttribute('aria-pressed', String(mine));
    });
  }, [reactionRows, comments, user, contentHtml]);

  const current = active || selection;
  const currentMine = Boolean(current && reactionRows.some(
    (row) => row.passage_key === current.key && row.user_id === user?.id
  ));
  const currentComments = current
    ? comments.filter((item) => item.passage_key === current.key && (item.quote || '') === (current.quote || ''))
    : [];

  async function toggleReaction(key) {
    if (!user) {
      setNotice('Log in to react to a passage.');
      return;
    }
    if (!key || busy) return;
    setBusy(true);
    setNotice('');
    const existing = reactionRows.find((row) => row.passage_key === key && row.user_id === user.id);
    const result = existing
      ? await supabase.from('passage_reactions').delete().eq('chapter_id', chapterId).eq('passage_key', key).eq('user_id', user.id)
      : await supabase.from('passage_reactions').insert({
          chapter_id: chapterId, passage_key: key, user_id: user.id, reaction: REACTION,
        });
    if (result.error) setNotice('Could not save your reaction. Please try again.');
    else await loadInteractions();
    setBusy(false);
  }

  async function postComment(event) {
    event.preventDefault();
    if (!user) { setNotice('Log in to comment on a passage.'); return; }
    if (!current || !body.trim() || busy) return;
    setBusy(true);
    setNotice('');
    const { error } = await supabase.from('passage_comments').insert({
      chapter_id: chapterId,
      passage_key: current.key,
      quote: current.quote || null,
      body: body.trim(),
      user_id: user.id,
    });
    if (error) setNotice('Could not post your comment. Please try again.');
    else { setBody(''); await loadInteractions(); }
    setBusy(false);
  }

  return <>
    <div ref={rootRef} className="passage-content" dangerouslySetInnerHTML={{ __html: contentHtml }} />
    {notice && <p className="passage-notice" role="status">
      {notice} {!user && <Link href={'/login?next=' + encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : '/')}>Log in</Link>}
    </p>}
    {selection && !active && <div className="passage-selection-pop" style={{ top: selection.top, left: selection.left }}>
      <button type="button" onClick={() => toggleReaction(selection.key)} disabled={busy} aria-label="React to selected sentence">💜</button>
      <button type="button" onClick={() => { setActive(selection); setSelection(null); setNotice(''); }}>💬 Comment</button>
      <button type="button" onClick={() => setSelection(null)} aria-label="Close">×</button>
    </div>}
    {active && <section className="passage-panel" aria-label="Passage comments and reactions">
      <div className="passage-panel-head">
        <div><b>{active.quote ? 'Selected sentence' : 'This paragraph'}</b>{active.quote && <blockquote>“{active.quote}”</blockquote>}</div>
        <button type="button" className="passage-close" onClick={() => setActive(null)} aria-label="Close passage discussion">×</button>
      </div>
      <div className="passage-reactions">
        <button type="button" className={currentMine ? 'is-mine' : ''} aria-pressed={currentMine} disabled={busy} onClick={() => toggleReaction(active.key)}>
          💜 <span>{reactionRows.filter((row) => row.passage_key === active.key).length}</span>
        </button>
      </div>
      {currentComments.length > 0 && <ul className="passage-comments">{currentComments.map((item) => <li key={item.id}><p>{item.body}</p><small>{new Date(item.created_at).toLocaleDateString()}</small></li>)}</ul>}
      {user ? <form className="passage-comment-form" onSubmit={postComment}>
        <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={1000} rows={2} placeholder="Add a comment about this part…" aria-label="Comment on this passage" />
        <button className="btn small" disabled={busy || !body.trim()}>{busy ? 'Posting…' : 'Comment'}</button>
      </form> : <p className="fine"><Link className="linkbtn" href={'/login?next=' + encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : '/')}>Log in</Link> to react or comment.</p>}
    </section>}
  </>;
}
