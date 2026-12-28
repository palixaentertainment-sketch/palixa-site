'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase, configured } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import Avatar from '@/components/Avatar';
import { formatBookTitle } from '@/lib/format';

const CATEGORIES = [
  ['all', 'All posts'],
  ['reading-room', 'Reading Room'],
  ['writers-corner', "Writers’ Corner"],
  ['share-your-work', 'Share Your Work'],
  ['comics-art', 'Comics & Art'],
  ['announcements', 'Palixia Announcements'],
  ['general', 'General Lounge'],
];
const LABELS = Object.fromEntries(CATEGORIES.filter(([id]) => id !== 'all'));

function timeLabel(value) {
  const ms = Math.max(0, Date.now() - new Date(value).getTime());
  if (ms < 60_000) return 'just now';
  if (ms < 3_600_000) return Math.floor(ms / 60_000) + 'm ago';
  if (ms < 86_400_000) return Math.floor(ms / 3_600_000) + 'h ago';
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export default function CommunityPage() {
  const { user, profile } = useAuth();
  const isActiveAdmin = Boolean(profile && profile.role === 'admin' && profile.status === 'active');
  const [posts, setPosts] = useState(null);
  const [category, setCategory] = useState('all');
  const [feedSort, setFeedSort] = useState('recent');
  const [openPostMenu, setOpenPostMenu] = useState(null);
  const [postCategory, setPostCategory] = useState('general');
  const [body, setBody] = useState('');
  const [topic, setTopic] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [bookId, setBookId] = useState('');
  const [books, setBooks] = useState([]);
  const [comments, setComments] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [sendingComment, setSendingComment] = useState({});
  const [commentErrors, setCommentErrors] = useState({});
  const [openComments, setOpenComments] = useState({});
  const [expandedPosts, setExpandedPosts] = useState({});
  const [editingPost, setEditingPost] = useState(null);
  const [postEditBody, setPostEditBody] = useState('');
  const [postEditTopic, setPostEditTopic] = useState('');
  const [editingComment, setEditingComment] = useState(null);
  const [commentEditBody, setCommentEditBody] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [loadErrorMessage, setLoadErrorMessage] = useState('');

  const loadPosts = useCallback(async () => {
    if (!configured) { setPosts([]); setLoadError(true); setLoadErrorMessage('Supabase is not configured in this deployment.'); return; }
    const { data, error: queryError } = await supabase
      .from('community_posts')
      .select('id,user_id,category,topic,body,image_url,book_id,created_at,pinned_at,profiles!community_posts_user_id_fkey(name,username,avatar_url),books(id,title,book_type,cover_url),community_likes(user_id),community_comments(id),community_like_adjustments(adjustment_count)')
      .eq('status', 'visible')
      .order('created_at', { ascending: false })
      .limit(60);
    if (queryError) {
      console.error('Community feed could not load:', queryError);
      setPosts([]);
      setLoadError(true);
      setLoadErrorMessage(queryError.message || 'Unknown database error');
      return;
    }
    setLoadError(false);
    setLoadErrorMessage('');
    setPosts((data || []).map((post) => ({
      ...post,
      likeCount: (post.community_likes || []).length + Number((Array.isArray(post.community_like_adjustments) ? post.community_like_adjustments[0] : post.community_like_adjustments)?.adjustment_count || 0),
      commentCount: (post.community_comments || []).length,
      liked: Boolean(user && (post.community_likes || []).some((like) => like.user_id === user.id)),
    })));
  }, [user]);

  useEffect(() => { loadPosts(); }, [loadPosts]);

  useEffect(() => {
    if (!configured) return;
    supabase.from('book_cards').select('id,title,book_type').order('title').limit(200)
      .then(({ data }) => setBooks(data || []));
  }, []);

  function handleImageChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Choose a JPG, PNG, WebP, or GIF image.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('That picture is too big. Choose one under 5 MB.');
      e.target.value = '';
      return;
    }
    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function createPost(e) {
    e.preventDefault();
    if (!user) { setError('Log in to post in the Community.'); return; }
    if (!body.trim()) { setError('Write a caption or message before posting.'); return; }
    setBusy(true); setError(''); setNotice('');
    let imageUrl = null;
    let uploadedPath = null;

    if (imageFile) {
      const extension = imageFile.name.split('.').pop().toLowerCase();
      uploadedPath = user.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 9) + '.' + extension;
      const { error: uploadError } = await supabase.storage.from('community-images').upload(uploadedPath, imageFile, {
        cacheControl: '3600', contentType: imageFile.type, upsert: false,
      });
      if (uploadError) {
        console.error('Community image upload failed:', uploadError);
        setBusy(false);
        setError('The image could not be uploaded. Please check the Community image setup and try again.');
        return;
      }
      imageUrl = supabase.storage.from('community-images').getPublicUrl(uploadedPath).data.publicUrl;
    }

    const { error: insertError } = await supabase.from('community_posts').insert({
      user_id: user.id, category: postCategory,
      topic: topic.trim() || null, body: body.trim(), image_url: imageUrl, book_id: bookId || null,
    });
    if (insertError) {
      console.error('Community post could not be published:', insertError);
      if (uploadedPath) await supabase.storage.from('community-images').remove([uploadedPath]);
      setBusy(false);
      setError('Your post could not be published. Please check the Community image setup and try again.');
      return;
    }
    setBusy(false);
    setBody(''); setTopic(''); setBookId(''); setPostCategory('general');
    setImageFile(null); setImagePreview('');
    const fileInput = document.getElementById('community-image');
    if (fileInput) fileInput.value = '';
    setNotice('Your post is live.');
    document.getElementById('community-sheet')?.close();
    await loadPosts();
  }

  async function toggleLike(post) {
    if (!user) { setNotice('Log in to like posts.'); return; }
    setNotice('');
    const result = post.liked
      ? await supabase.from('community_likes').delete().eq('post_id', post.id).eq('user_id', user.id)
      : await supabase.from('community_likes').insert({ post_id: post.id, user_id: user.id });
    if (result.error) { setNotice('Could not save your like. Please try again.'); return; }
    await loadPosts();
  }

  async function loadComments(postId, force = false) {
    setOpenComments((old) => ({ ...old, [postId]: true }));
    if (comments[postId] && !force) return;
    const { data, error: commentError } = await supabase.from('community_comments')
      .select('id,post_id,user_id,parent_id,body,created_at,profiles!community_comments_user_id_fkey(name,username)')
      .eq('post_id', postId).eq('status', 'visible').order('created_at').limit(100);
    if (commentError) { setNotice('Comments could not load right now.'); return; }
    setComments((old) => ({ ...old, [postId]: data || [] }));
  }

  async function addComment(postId, parentId = null) {
    const key = postId + (parentId || '');
    const text = (commentDrafts[key] || '').trim();
    if (!user) { setCommentErrors((old) => ({ ...old, [key]: 'Please log in to reply.' })); return; }
    if (!text) { setCommentErrors((old) => ({ ...old, [key]: 'Type your comment first.' })); return; }
    if (sendingComment[key]) return;
    setSendingComment((old) => ({ ...old, [key]: true }));
    setCommentErrors((old) => ({ ...old, [key]: '' }));
    setNotice('');
    try {
      const { error: commentError } = await supabase.from('community_comments').insert({
        post_id: postId, user_id: user.id, parent_id: parentId, body: text,
      });
      if (commentError) throw commentError;
      setCommentDrafts((old) => ({ ...old, [key]: '' }));
      setComments((old) => ({ ...old, [postId]: null }));
      await loadComments(postId, true);
      await loadPosts();
    } catch (commentError) {
      console.error('Community comment could not be posted:', commentError);
      setCommentErrors((old) => ({ ...old, [key]: 'Could not send: ' + (commentError?.message || 'Please refresh and try again.') }));
    } finally {
      setSendingComment((old) => ({ ...old, [key]: false }));
    }
  }

  async function savePostEdit(postId) {
    const nextBody = postEditBody.trim();
    if (!nextBody) { setNotice('A post cannot be empty.'); return; }
    setSavingEdit(true);
    const { error: updateError } = await supabase.from('community_posts').update({ topic: postEditTopic.trim() || null, body: nextBody, updated_at: new Date().toISOString() }).eq('id', postId).eq('user_id', user.id);
    setSavingEdit(false);
    if (updateError) { setNotice('Could not edit this post. Please try again.'); return; }
    setEditingPost(null); setNotice('Post updated.'); await loadPosts();
  }

  async function saveCommunityCommentEdit(commentId, postId) {
    const nextBody = commentEditBody.trim();
    if (!nextBody) { setNotice('A comment cannot be empty.'); return; }
    setSavingEdit(true);
    const { error: updateError } = await supabase.from('community_comments').update({ body: nextBody, updated_at: new Date().toISOString() }).eq('id', commentId).eq('user_id', user.id);
    setSavingEdit(false);
    if (updateError) { setNotice('Could not edit this reply. Please try again.'); return; }
    setEditingComment(null); setNotice('Reply updated.'); await loadComments(postId, true);
  }

  async function deleteCommunityComment(commentId, postId) {
    if (!window.confirm('Delete this comment or reply? This cannot be undone.')) return;
    const { error: deleteError } = await supabase.from('community_comments').delete().eq('id', commentId).eq('user_id', user.id);
    if (deleteError) { setNotice('Could not delete this reply. Please try again.'); return; }
    setNotice('Comment deleted.'); await loadComments(postId, true); await loadPosts();
  }

  async function deletePost(postId) {
    if (!window.confirm('Delete this post? This cannot be undone.')) return;
    const { error: deleteError } = await supabase.from('community_posts').delete().eq('id', postId);
    if (deleteError) { setNotice('Could not delete this post.'); return; }
    setNotice('Post deleted.');
    await loadPosts();
  }

  async function sharePost(postId) {
    const postUrl = window.location.origin + '/community#post-' + encodeURIComponent(postId);
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Palixia Community post', url: postUrl });
        return;
      }
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(postUrl);
        setNotice('Post link copied!');
        return;
      }
    } catch (shareError) {
      if (shareError && shareError.name === 'AbortError') return;
      console.error('Could not share community post:', shareError);
    }
    window.prompt('Copy this link to share the post:', postUrl);
  }

  async function togglePin(post) {
    if (!isActiveAdmin) return;
    const shouldPin = !post.pinned_at;
    const { error: pinError } = await supabase.rpc('admin_pin_community_post', {
      p_post_id: post.id,
      p_pin: shouldPin,
    });
    if (pinError) {
      setNotice(pinError.message?.includes('Maximum of 3') ? 'You can pin up to 3 community posts. Unpin one before adding another.' : 'Could not update the pinned post. Please try again.');
      return;
    }
    setNotice(shouldPin ? 'Post pinned to the top of the Community feed.' : 'Post unpinned.');
    await loadPosts();
  }

  async function reportPost(postId) {
    await reportCommunityItem('community_post', postId, 'Briefly tell us why you are reporting this post:');
  }

  async function reportCommunityItem(targetType, targetId, promptText = 'Briefly tell us why you are reporting this item:') {
    if (!user) { setNotice('Log in to report this item.'); return; }
    const reason = window.prompt(promptText);
    if (reason === null) return;
    if (reason.trim().length < 3) { setNotice('Please enter a short reason for the report.'); return; }
    const { error: reportError } = await supabase.rpc('submit_moderation_report', {
      p_target_type: targetType, p_target_id: targetId, p_reason: reason.trim().slice(0, 500),
    });
    setNotice(reportError ? 'The report could not be saved. Please try again.' : 'Thank you. Your report has been submitted to Palixia moderation.');
  }

  const visiblePosts = (posts || []).filter((post) => category === 'all' || post.category === category).slice().sort((a, b) => {
    const pinOrder = Number(Boolean(b.pinned_at)) - Number(Boolean(a.pinned_at));
    if (pinOrder) return pinOrder;
    return feedSort === 'discussed'
      ? (b.commentCount + b.likeCount) - (a.commentCount + a.likeCount)
      : new Date(b.created_at) - new Date(a.created_at);
  });
  const trendingPosts = (posts || []).filter((post) => (category === 'all' || post.category === category) && post.likeCount + post.commentCount > 0).slice().sort((a, b) => (b.commentCount * 2 + b.likeCount) - (a.commentCount * 2 + a.likeCount)).slice(0, 3);

  return (
    <div className="community cm stack">
      <h1 className="cm-title">Come gist about books.</h1>
      <div className="cm-rooms" aria-label="Community rooms">
        {CATEGORIES.filter(([id]) => id !== 'all').map(([id, label]) => {
          const roomMeta = {
            'reading-room': ['📖', '#b89cf8'],
            'writers-corner': ['✍️', '#f28bb4'],
            'share-your-work': ['📚', '#5fd0c5'],
            'comics-art': ['🎨', '#f5b75c'],
            announcements: ['📢', '#7fb2ff'],
            general: ['💬', '#8ed68a'],
          };
          const [emoji, color] = roomMeta[id];
          return <button key={id} type="button" className="cm-room" style={{ '--c': color }} aria-pressed={category === id} onClick={() => { setCategory((current) => current === id ? 'all' : id); document.getElementById('community-feed')?.scrollIntoView({ behavior: 'smooth' }); }}><span>{emoji}</span>{label === 'Palixia Announcements' ? 'Announcements' : label}</button>;
        })}
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}
      {loadError && (
        <div className="notice">
          <b>Community setup is not finished yet.</b>
          <p>The Community feed could not load. Your tables exist, so we’re checking the exact database error.</p><p className="fine">Technical detail: {loadErrorMessage || 'No details returned.'}</p>
        </div>
      )}

      <button type="button" className="cm-plus" aria-label="Write a post" onClick={() => document.getElementById('community-sheet')?.showModal()}>+</button>
      <dialog className="cm-sheet" id="community-sheet" aria-label="Create a community post">
        {user ? (
          <form id="pc" className="pc" onSubmit={createPost}>
            <header className="pc-top">
              <button type="button" className="pc-cancel" onClick={() => document.getElementById('community-sheet')?.close()}>Cancel</button>
              <button type="submit" className="pc-post" disabled={!body.trim() || busy}>{busy ? 'Posting…' : 'Post'}</button>
            </header>
            <select className="pc-room" name="room" value={postCategory} onChange={(e) => setPostCategory(e.target.value)} aria-label="Category">
              {CATEGORIES.filter(([id]) => id !== 'all' && (id !== 'announcements' || isActiveAdmin)).map(([id, label]) => <option key={id} value={id}>{label === 'Palixia Announcements' ? 'Announcements' : label}</option>)}
            </select>
            <label className="sr-only" htmlFor="community-topic">Title (optional)</label>
            <input id="community-topic" className="pc-title" type="text" name="title" maxLength={100} placeholder="Title (optional)" aria-label="Title (optional)" value={topic} onChange={(e) => setTopic(e.target.value)} />
            <label className="sr-only" htmlFor="community-body">Your post</label>
            <textarea name="body" id="community-body" maxLength={2000} placeholder="What are you reading, writing, or thinking about?" aria-label="Your post" value={body} onChange={(e) => setBody(e.target.value)} />
            <div className="pc-add">
              <label className="pc-tool" htmlFor="community-image">
                <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="8.5" cy="9" r="1.5" />
                  <path d="m21 15-5-5L5 20" />
                </svg>
                <span>{imageFile ? 'Image added' : 'Add image'}</span>
              </label>
              <input id="community-image" className="sr-only" type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleImageChange} disabled={busy} />
              <label className="pc-tool pc-book-tool">
                <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z" />
                  <path d="M4 5.5v16.5M8 7h8M8 11h8" />
                </svg>
                <select className="pc-book-select" value={bookId} onChange={(e) => setBookId(e.target.value)} aria-label="Attach book or comic">
                  <option value="">Attach book</option>
                  {books.map((book) => <option key={book.id} value={book.id}>{formatBookTitle(book.title)}{book.book_type === 'comic' ? ' · Comic' : ''}</option>)}
                </select>
              </label>
              <small><span>{body.length}</span> / 2000</small>
            </div>
            {imagePreview && (
              <div className="pc-image-preview">
                <img src={imagePreview} alt="Preview of the image attached to your post" />
                <button type="button" className="linkbtn" onClick={() => {
                  setImageFile(null); setImagePreview('');
                  const input = document.getElementById('community-image');
                  if (input) input.value = '';
                }} disabled={busy}>Remove image</button>
              </div>
            )}
            <p className="pc-error" role="alert" hidden={!error}>{error}</p>
          </form>
        ) : (
          <div className="cm-login">
            <div className="cm-top"><button type="button" className="cm-cancel" onClick={() => document.getElementById('community-sheet')?.close()}>Cancel</button></div>
            <p className="muted"><Link className="linkbtn" href="/login?next=%2Fcommunity">Log in</Link> or <Link className="linkbtn" href="/signup">create an account</Link> to join the conversation.</p>
          </div>
        )}
      </dialog>

      {trendingPosts.length > 0 && <section className="community-trending">
        <div className="community-section-heading"><div><p className="mono">PEOPLE ARE TALKING</p><h2 className="h2">Trending discussions</h2></div></div>
        <div className="community-trending-list cm-trend">{trendingPosts.map((post) => <button type="button" key={post.id} className="community-trending-item cm-trend-card" onClick={() => document.getElementById('post-' + post.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}><span className="community-trending-category cm-trend-category">{LABELS[post.category] || 'General Lounge'}</span><b>{post.body.length > 105 ? post.body.slice(0, 105).trim() + '…' : post.body}</b><span className="fine">{post.commentCount} {post.commentCount === 1 ? 'reply' : 'replies'} · {post.likeCount} likes</span></button>)}</div>
      </section>}
      <section className="stack" id="community-feed">
        <div className="community-feed-head cm-head">
          <h2 className="h2">Community feed</h2>
          <span className="fine">{visiblePosts.length} {visiblePosts.length === 1 ? 'post' : 'posts'}</span>
        </div>
        <div className="community-sort cm-sort" role="group" aria-label="Sort community posts">
          <button type="button" className={feedSort === 'recent' ? 'active' : ''} onClick={() => setFeedSort('recent')}>Recent</button>
          <button type="button" className={feedSort === 'discussed' ? 'active' : ''} onClick={() => setFeedSort('discussed')}>Most discussed</button>
        </div>

        {posts === null && <p className="muted">Loading community posts…</p>}
        {posts && !loadError && visiblePosts.length === 0 && (
          <div className="empty"><div><b>No posts here yet.</b><p>Start a conversation and give the community something to talk about.</p></div></div>
        )}
        {visiblePosts.map((post) => {
          const mine = user && post.user_id === user.id;
          const topComments = (comments[post.id] || []).filter((c) => !c.parent_id);
          return (
            <article className="community-post cm-post" id={"post-" + post.id} key={post.id}>
              <div className="community-post-head">
                <Avatar src={post.profiles && post.profiles.avatar_url} name={post.profiles ? post.profiles.name : 'Reader'} size="2.7rem" />
                <div className="community-post-by">
                  <b>{post.profiles ? post.profiles.name : 'Reader'}</b>
                  <span className="fine">{post.profiles ? '@' + post.profiles.username + ' · ' : ''}{timeLabel(post.created_at)}</span>
                </div>
                <div className="community-post-labels">
                  <span className="community-category cm-tag" style={{ '--c': ({ 'reading-room':'#b89cf8', 'writers-corner':'#f28bb4', 'share-your-work':'#5fd0c5', 'comics-art':'#f5b75c', announcements:'#7fb2ff', general:'#8ed68a' })[post.category] || '#8ed68a' }}>{LABELS[post.category] || 'General Lounge'}</span>
                    </div>
                <div className="community-post-menu">
                  <button
                    type="button"
                    className="community-post-menu-button"
                    aria-label="Post options"
                    aria-haspopup="menu"
                    aria-expanded={openPostMenu === post.id}
                    onClick={() => setOpenPostMenu((current) => current === post.id ? null : post.id)}
                  >⋯</button>
                  {openPostMenu === post.id && (
                    <div className="community-post-menu-list" role="menu" aria-label="Post options">
                      {isActiveAdmin && <button type="button" role="menuitem" onClick={() => { setOpenPostMenu(null); togglePin(post); }}>{post.pinned_at ? 'Unpin' : '📌 Pin'}</button>}
                      {mine && <button type="button" role="menuitem" onClick={() => { setOpenPostMenu(null); setEditingPost(post.id); setPostEditBody(post.body); setPostEditTopic(post.topic || ''); }}>Edit</button>}
                      {mine && <button type="button" role="menuitem" className="community-menu-delete" onClick={() => { setOpenPostMenu(null); deletePost(post.id); }}>Delete</button>}
                      {!mine && <button type="button" role="menuitem" onClick={() => { setOpenPostMenu(null); reportPost(post.id); }}>Report</button>}
                    </div>
                  )}
                </div>
              </div>
              {post.pinned_at && <div className="community-pinned-badge" aria-label="Pinned by Palixia">📌 <span>Pinned by Palixia</span></div>}
              {editingPost === post.id ? (
                <form className="stack" onSubmit={(e) => { e.preventDefault(); savePostEdit(post.id); }}>
                  <input className="in community-topic-input" type="text" maxLength={100} placeholder="Add a topic or title (optional)" value={postEditTopic} onChange={(e) => setPostEditTopic(e.target.value)} aria-label="Edit post topic (optional)" />
                  <textarea className="in" rows={4} maxLength={2000} value={postEditBody} onChange={(e) => setPostEditBody(e.target.value)} aria-label="Edit your community post" />
                  <div className="row"><button className="btn small" disabled={savingEdit}>{savingEdit ? 'Saving…' : 'Save changes'}</button><button className="btn ghost small" type="button" onClick={() => setEditingPost(null)}>Cancel</button></div>
                </form>
              ) : (
                <div className="community-post-copy">
                  {post.topic && <h3 className="community-post-topic">{post.topic}</h3>}
                  <p className={'community-post-body cm-clamp' + (post.body.length > 280 && !expandedPosts[post.id] ? ' community-post-body-collapsed' : '')}>{post.body}</p>
                  {post.body.length > 280 && (
                    <button
                      type="button"
                      className="linkbtn community-read-more cm-more"
                      aria-expanded={Boolean(expandedPosts[post.id])}
                      onClick={() => setExpandedPosts((old) => ({ ...old, [post.id]: !old[post.id] }))}
                    >
                      {expandedPosts[post.id] ? 'Show less' : 'Read more'}
                    </button>
                  )}
                </div>
              )}
              {post.image_url && <a className="community-post-image-link" href={post.image_url} target="_blank" rel="noreferrer" aria-label="Open attached image in full size"><img className="community-post-image" src={post.image_url} alt={'Image shared by ' + (post.profiles ? post.profiles.name : 'a community member')} loading="lazy" /></a>}
              {post.books && <Link className="community-book-link cm-book" href={'/book/' + post.books.id}>{post.books.cover_url ? <img src={post.books.cover_url} alt="" loading="lazy" /> : <span className="cm-book-icon">📚</span>}<b>{formatBookTitle(post.books.title)}{post.books.book_type === 'comic' ? ' · Comic' : ''}</b><span>Open story →</span></Link>}
              <div className="community-post-actions cm-actions">
                <button className={'linkbtn' + (post.liked ? ' community-liked' : '')} type="button" onClick={() => toggleLike(post)} aria-pressed={post.liked}>♥ {post.likeCount} {post.likeCount === 1 ? 'like' : 'likes'}</button>
                <button className="linkbtn" type="button" onClick={() => openComments[post.id] ? setOpenComments((old) => ({ ...old, [post.id]: false })) : loadComments(post.id)}>💬 {post.commentCount} {post.commentCount === 1 ? 'reply' : 'replies'}</button>
                <button className="linkbtn" type="button" onClick={() => sharePost(post.id)} aria-label="Share post link" title="Share post link">
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: 'middle' }}>
                    <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </svg>
                </button>

              </div>
              {openComments[post.id] && (
                <div className="community-comments">
                  {comments[post.id] === null && <p className="fine">Loading replies…</p>}
                  {comments[post.id] && comments[post.id].length === 0 && <p className="fine">No replies yet. Start the conversation.</p>}
                  {(comments[post.id] || []).map((comment) => comment.parent_id ? null : (
                    <div className="community-comment" key={comment.id}>
                      <p className="fine"><b>{comment.profiles ? comment.profiles.name : 'Reader'}</b> · {timeLabel(comment.created_at)}</p>
                      {editingComment === comment.id ? <form className="stack" onSubmit={(e) => { e.preventDefault(); saveCommunityCommentEdit(comment.id, post.id); }}><textarea className="in" rows={2} maxLength={1000} value={commentEditBody} onChange={(e) => setCommentEditBody(e.target.value)} aria-label="Edit your comment" /><div className="row"><button className="btn ghost small" disabled={savingEdit}>{savingEdit ? 'Saving…' : 'Save'}</button><button className="linkbtn fine" type="button" onClick={() => setEditingComment(null)}>Cancel</button></div></form> : <p>{comment.body}</p>}
                      {user && user.id === comment.user_id && editingComment !== comment.id && <div className="row"><button type="button" className="linkbtn fine" onClick={() => { setEditingComment(comment.id); setCommentEditBody(comment.body); }}>Edit</button><button type="button" className="linkbtn fine" onClick={() => deleteCommunityComment(comment.id, post.id)}>Delete</button></div>}
                      {user && user.id !== comment.user_id && <button type="button" className="linkbtn fine" onClick={() => reportCommunityItem('community_comment', comment.id, 'Why are you reporting this comment?')}>Report comment</button>}
                      {(comments[post.id] || []).filter((reply) => reply.parent_id === comment.id).map((reply) => (
                        <div className="community-reply" key={reply.id}><p className="fine"><b>{reply.profiles ? reply.profiles.name : 'Reader'}</b> · {timeLabel(reply.created_at)}</p>{editingComment === reply.id ? <form className="stack" onSubmit={(e) => { e.preventDefault(); saveCommunityCommentEdit(reply.id, post.id); }}><textarea className="in" rows={2} maxLength={1000} value={commentEditBody} onChange={(e) => setCommentEditBody(e.target.value)} aria-label="Edit your reply" /><div className="row"><button className="btn ghost small" disabled={savingEdit}>{savingEdit ? 'Saving…' : 'Save'}</button><button className="linkbtn fine" type="button" onClick={() => setEditingComment(null)}>Cancel</button></div></form> : <p>{reply.body}</p>}{user && user.id === reply.user_id && editingComment !== reply.id && <div className="row"><button type="button" className="linkbtn fine" onClick={() => { setEditingComment(reply.id); setCommentEditBody(reply.body); }}>Edit</button><button type="button" className="linkbtn fine" onClick={() => deleteCommunityComment(reply.id, post.id)}>Delete</button></div>}{user && user.id !== reply.user_id && <button type="button" className="linkbtn fine" onClick={() => reportCommunityItem('community_comment', reply.id, 'Why are you reporting this reply?')}>Report reply</button>}</div>
                      ))}
                      {user && <form className="community-reply-form" onSubmit={(e) => { e.preventDefault(); addComment(post.id, comment.id); }}>
                        <input className="in" maxLength={1000} placeholder="Reply to this comment…" value={commentDrafts[post.id + comment.id] || ''} onChange={(e) => setCommentDrafts((old) => ({ ...old, [post.id + comment.id]: e.target.value }))} />
                        <button type="submit" className="btn ghost small" disabled={Boolean(sendingComment[post.id + comment.id])}>{sendingComment[post.id + comment.id] ? 'Sending…' : 'Reply'}</button>
                        {commentErrors[post.id + comment.id] && <p className="msg-err" role="alert">{commentErrors[post.id + comment.id]}</p>}
                      </form>}
                    </div>
                  ))}
                  {user && <form className="community-reply-form" onSubmit={(e) => { e.preventDefault(); addComment(post.id); }}>
                    <input className="in" maxLength={1000} placeholder="Write a reply…" value={commentDrafts[post.id] || ''} onChange={(e) => setCommentDrafts((old) => ({ ...old, [post.id]: e.target.value }))} />
                    <button type="submit" className="btn small" disabled={Boolean(sendingComment[post.id])}>{sendingComment[post.id] ? 'Sending…' : 'Comment'}</button>
                    {commentErrors[post.id] && <p className="msg-err" role="alert">{commentErrors[post.id]}</p>}
                  </form>}
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
