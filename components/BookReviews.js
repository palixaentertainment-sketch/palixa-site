'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

function Stars({ value, interactive = false, onChange }) {
  return <span className="br-stars" role={interactive ? 'group' : 'img'} aria-label={value + ' out of 5 stars'}>
    {[1, 2, 3, 4, 5].map((star) => interactive ? (
      <button key={star} type="button" className={star <= value ? 'is-filled' : ''} aria-label={'Rate ' + star + ' out of 5'} aria-pressed={value === star} onClick={() => onChange(star)}>★</button>
    ) : <span key={star} className={star <= value ? 'is-filled' : ''}>★</span>)}
  </span>;
}

export default function BookReviews({ bookId, authorId, isOwner }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [myReview, setMyReview] = useState(null);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('book_reviews')
      .select('id,book_id,user_id,rating,body,status,created_at,updated_at')
      .eq('book_id', bookId).order('created_at', { ascending: false });
    if (error) {
      setMessage('Reviews could not load right now. Please try again.');
      setLoading(false);
      return;
    }
    const rows = data || [];
    setReviews(rows.filter((row) => row.status === 'visible' || row.user_id === user?.id));
    const own = rows.find((row) => row.user_id === user?.id) || null;
    setMyReview(own);
    if (own && !editing) { setRating(own.rating); setBody(own.body); }
    const ids = [...new Set(rows.map((row) => row.user_id))];
    if (ids.length) {
      const { data: people } = await supabase.from('profiles').select('id,name,username,avatar_url').in('id', ids);
      setProfiles(Object.fromEntries((people || []).map((person) => [person.id, person])));
    } else setProfiles({});
    setLoading(false);
  }, [bookId, user, editing]);

  useEffect(() => { load(); }, [load]);

  const visibleReviews = reviews.filter((row) => row.status === 'visible');
  const average = useMemo(() => visibleReviews.length
    ? visibleReviews.reduce((sum, row) => sum + Number(row.rating), 0) / visibleReviews.length
    : 0, [visibleReviews]);

  function startEdit() {
    setRating(myReview?.rating || 0);
    setBody(myReview?.body || '');
    setEditing(true);
    setMessage('');
  }

  async function submit(event) {
    event.preventDefault();
    if (!user) { setMessage('Log in to leave a review.'); return; }
    if (!rating) { setMessage('Choose a star rating first.'); return; }
    if (body.trim().length < 20) { setMessage('Please write at least 20 characters.'); return; }
    if (body.trim().length > 2000) { setMessage('Reviews can be up to 2,000 characters.'); return; }
    setSaving(true); setMessage('');
    const payload = { rating, body: body.trim(), status: 'visible', updated_at: new Date().toISOString() };
    const result = myReview
      ? await supabase.from('book_reviews').update(payload).eq('id', myReview.id).eq('user_id', user.id)
      : await supabase.from('book_reviews').insert({ ...payload, book_id: bookId, user_id: user.id, status: 'visible' });
    if (result.error) {
      setMessage(result.error.code === '23505' ? 'You have already reviewed this book. Refresh and edit your review.' : 'Your review could not be saved. Please try again.');
    } else {
      setEditing(false);
      setMessage('Your review has been saved.');
      await load();
    }
    setSaving(false);
  }

  async function removeReview() {
    if (!myReview || !window.confirm('Delete your review?')) return;
    const { error } = await supabase.from('book_reviews').delete().eq('id', myReview.id).eq('user_id', user.id);
    if (error) setMessage('Your review could not be deleted. Please try again.');
    else { setMyReview(null); setRating(0); setBody(''); setEditing(false); setMessage('Your review has been deleted.'); await load(); }
  }

  async function reportReview(review) {
    if (!user) { setMessage('Log in to report a review.'); return; }
    const reason = window.prompt('Why are you reporting this review?');
    if (reason === null) return;
    if (reason.trim().length < 3) { setMessage('Please enter a short reason.'); return; }
    const { error } = await supabase.rpc('submit_moderation_report', {
      p_target_type: 'book_review', p_target_id: review.id, p_reason: reason.trim().slice(0, 500),
    });
    setMessage(error ? 'The report could not be sent. Please try again.' : 'Thanks. Your report has been sent to Palixia moderation.');
  }

  return <section className="book-reviews" aria-labelledby="book-reviews-heading">
    <div className="br-heading">
      <div><p className="br-kicker">READER FEEDBACK</p><h2 id="book-reviews-heading">Ratings &amp; Reviews</h2></div>
      <div className="br-summary">
        <strong>{visibleReviews.length ? average.toFixed(1) : '—'}</strong>
        <Stars value={Math.round(average)} />
        <span>{visibleReviews.length} {visibleReviews.length === 1 ? 'review' : 'reviews'}</span>
      </div>
    </div>

    {isOwner ? <p className="br-note">Readers can leave reviews for this book. You cannot review your own work.</p> : myReview && !editing ? (
      <div className="br-your-review">
        <div><b>Your review</b>{myReview.status !== 'visible' && <span className="br-hidden">Under moderation</span>}</div>
        <Stars value={myReview.rating} />
        <p>{myReview.body}</p>
        <div className="br-actions"><button type="button" onClick={startEdit}>Edit review</button><button type="button" onClick={removeReview}>Delete</button></div>
      </div>
    ) : user ? (
      <form className="br-form" onSubmit={submit}>
        <label htmlFor="book-review-body">{myReview ? 'Edit your review' : 'Share your thoughts about this book'}</label>
        <Stars value={rating} interactive onChange={setRating} />
        <textarea id="book-review-body" value={body} onChange={(event) => setBody(event.target.value)} minLength={20} maxLength={2000} rows={4} placeholder="What did you think of the story? What stood out to you?" required />
        <div className="br-form-footer"><span>{body.length}/2,000 characters</span><div><button type="button" className="br-cancel" onClick={() => { setEditing(false); setRating(myReview?.rating || 0); setBody(myReview?.body || ''); }}>Cancel</button><button className="br-submit" type="submit" disabled={saving}>{saving ? 'Saving…' : myReview ? 'Save changes' : 'Post review'}</button></div></div>
      </form>
    ) : <p className="br-note"><Link href={'/login?next=' + encodeURIComponent('/book/' + bookId)}>Log in</Link> to rate and review this book.</p>}

    {message && <p className="br-message" role="status">{message}</p>}
    <div className="br-list">
      {loading ? <p className="br-note">Loading reviews…</p> : visibleReviews.length === 0 ? <p className="br-note">No reviews yet. Be the first reader to share your thoughts.</p> : visibleReviews.map((review) => {
        const person = profiles[review.user_id];
        return <article className="br-review" key={review.id}>
          <div className="br-review-top"><div className="br-avatar">{(person?.name || 'R').slice(0, 1).toUpperCase()}</div><div className="br-review-by"><b>{person?.name || 'Palixia reader'}</b><span>{new Date(review.created_at).toLocaleDateString()}</span></div><Stars value={review.rating} /></div>
          <p>{review.body}</p>
          {user && user.id !== review.user_id && <button type="button" className="br-report" onClick={() => reportReview(review)}>Report review</button>}
        </article>;
      })}
    </div>
    <style jsx>{`
      .book-reviews{display:grid;gap:1rem;padding:1.25rem;border:1px solid var(--line);border-radius:16px;background:var(--surface, #fff);color:var(--ink,#1a1033)}
      .br-heading{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
      .br-kicker{font-size:.68rem;letter-spacing:.12em;font-weight:800;color:var(--muted);margin:0 0 .25rem}
      .br-heading h2{font-size:1.25rem;margin:0}
      .br-summary{display:grid;grid-template-columns:auto auto;align-items:center;column-gap:.4rem}
      .br-summary strong{font-size:1.5rem;line-height:1}
      .br-summary>span{grid-column:1/-1;text-align:right;color:var(--muted);font-size:.72rem}
      .br-stars{display:inline-flex;gap:.12rem;color:#c9c3d3;font-size:1.05rem;white-space:nowrap}
      .br-stars .is-filled{color:#d69b25}
      .br-stars button{border:0;background:transparent;color:inherit;padding:0 .08rem;font-size:1.45rem;line-height:1.4;cursor:pointer;min-width:30px;min-height:34px}
      .br-stars button.is-filled{color:#d69b25}
      .br-form,.br-your-review{display:grid;gap:.65rem;padding:1rem;border-radius:12px;background:var(--surface-2,rgba(124,58,237,.055))}
      .br-form label{font-weight:750}
      .br-form textarea{width:100%;min-height:7rem;padding:.8rem;border:1px solid var(--line);border-radius:9px;background:var(--surface,#fff);color:var(--ink);font:inherit;resize:vertical}
      .br-form-footer,.br-form-footer>div,.br-actions{display:flex;align-items:center;justify-content:space-between;gap:.6rem;flex-wrap:wrap}
      .br-form-footer>span,.br-review-by span{font-size:.75rem;color:var(--muted)}
      .br-form-footer button,.br-actions button,.br-report{font:inherit;cursor:pointer;border:0;background:none;color:var(--accent,#6d28d9);font-weight:700;padding:.45rem}
      .br-form-footer .br-submit{background:var(--accent,#6d28d9);color:#fff;border-radius:8px;padding:.65rem .9rem}
      .br-submit:disabled{opacity:.6;cursor:wait}
      .br-note{color:var(--muted);font-size:.9rem;margin:0}
      .br-note a{color:var(--accent);font-weight:700}
      .br-message{margin:0;font-size:.85rem;color:var(--muted)}
      .br-list{display:grid}
      .br-review{padding:1rem 0;border-top:1px solid var(--line);display:grid;gap:.5rem}
      .br-review-top{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}
      .br-avatar{width:2.25rem;height:2.25rem;border-radius:50%;display:grid;place-items:center;background:#ede7fb;color:#4c1d95;font-weight:800}
      .br-review-by{display:grid;gap:.1rem;flex:1;min-width:6rem}
      .br-review p{margin:0;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
      .br-review .br-report{justify-self:start;font-size:.75rem;color:var(--muted)}
      .br-hidden{font-size:.72rem;color:var(--muted);margin-left:.5rem}
      @media(max-width:420px){.book-reviews{padding:1rem}.br-review-top{gap:.45rem}.br-review-top>.br-stars{width:100%;margin-left:2.8rem}}
    `}</style>
  </section>;
}
