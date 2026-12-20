'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

function safeHttpUrl(value) {\n  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.toString() : ''; } catch { return ''; }\n}\n\nfunction safeHttpUrl(value) {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.toString() : ''; } catch { return ''; }
}

function PublisherApplicationsPanel() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState('');
  const [notes, setNotes] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const { data, error: queryError } = await supabase
      .from('publisher_applications')
      .select('*')
      .order('created_at', { ascending: false });
    if (queryError) {
      setError('Could not load publisher applications. Make sure supabase/publisher_partnerships.sql has been run in Supabase. Details: ' + queryError.message);
      setApplications([]);
    } else {
      setApplications(data || []);
      setNotes(Object.fromEntries((data || []).map((item) => [item.id, item.admin_note || ''])));
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function updateApplication(application, changes) {
    setBusyId(application.id);
    setError('');
    setMessage('');
    const { error: updateError } = await supabase.from('publisher_applications')
      .update({ ...changes, updated_at: new Date().toISOString() })
      .eq('id', application.id);
    if (updateError) setError('Could not update this application. Please refresh and try again.');
    else {
      setMessage('Application updated.');
      await load();
    }
    setBusyId('');
  }

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Link className="linkbtn" href="/admin">← Admin dashboard</Link>
        <button className="btn ghost small" type="button" onClick={load} disabled={loading}>Refresh</button>
      </div>
      <header className="stack narrow">
        <p className="mono">PRIVATE ADMIN AREA</p>
        <h1 className="h1">Publisher applications</h1>
        <p className="muted">Review applications submitted through the public Publisher Partnerships page. Only admins can access these records.</p>
      </header>
      {error && <p className="msg-err" role="alert">{error}</p>}
      {message && <p className="notice" role="status">{message}</p>}
      {loading ? <p className="muted">Loading applications…</p> : applications.length === 0 ? <div className="empty"><p>No publisher applications have been submitted yet.</p></div> : (
        <div className="publisher-admin-list">
          {applications.map((application) => (
            <article className="publisher-admin-card stack" key={application.id}>
              <div className="publisher-admin-head">
                <div className="stack" style={{ gap: '.2rem', minWidth: 0 }}>
                  <h2 className="h2">{application.publisher_name}</h2>
                  <p className="fine">{application.country} · Submitted {new Date(application.created_at).toLocaleString()}</p>
                </div>
                <span className={'publisher-status publisher-status-' + application.status}>{application.status}</span>
              </div>
              <div className="publisher-admin-contact">
                <p><strong>Representative:</strong> {application.contact_name}{application.contact_role ? ' · ' + application.contact_role : ''}</p>
                <p><strong>Email:</strong> <a href={'mailto:' + application.contact_email}>{application.contact_email}</a></p>
                {application.contact_phone && <p><strong>Phone:</strong> {application.contact_phone}</p>}
                {application.website && <p><strong>Website:</strong> {safeHttpUrl(application.website) ? <a href={safeHttpUrl(application.website)} target="_blank" rel="noreferrer">{application.website}</a> : application.website}</p>}
              </div>
              <p>{application.description}</p>
              <div className="stack">
                <h3 className="h3">Submitted titles</h3>
                {(application.book_submissions || []).map((book, index) => (
                  <div className="publisher-admin-book" key={index}>
                    <strong>{book.title}</strong>
                    <span className="fine">by {book.author_name}{book.genre ? ' · ' + book.genre : ''}{book.publication_year ? ' · ' + book.publication_year : ''}</span>
                    <p>{book.synopsis}</p>
                    {book.complete_book_url && (safeHttpUrl(book.complete_book_url) ? <a href={safeHttpUrl(book.complete_book_url)} target="_blank" rel="noreferrer">Official full-book link</a> : <span className="fine">Submitted full-book link: {book.complete_book_url}</span>)}
                    <span className="fine">Proposed free preview: {book.proposed_free_chapters || 5} chapters</span>
                  </div>
                ))}
              </div>
              <label className="publisher-field"><span>Private admin note</span><textarea className="in" rows={2} maxLength={2000} value={notes[application.id] || ''} onChange={(e) => setNotes((current) => ({ ...current, [application.id]: e.target.value }))} /></label>
              <div className="publisher-admin-actions">
                <label className="publisher-field publisher-status-field"><span>Application status</span><select className="in" value={application.status} disabled={busyId === application.id} onChange={(e) => updateApplication(application, { status: e.target.value, admin_note: notes[application.id] || '' })}><option value="pending">Pending</option><option value="reviewing">Reviewing</option><option value="approved">Approved</option><option value="declined">Declined</option></select></label>
                <button className="btn small" type="button" disabled={busyId === application.id} onClick={() => updateApplication(application, { admin_note: notes[application.id] || '' })}>{busyId === application.id ? 'Saving…' : 'Save note'}</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PublisherApplicationsAdminPage() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=' + encodeURIComponent(pathname || '/admin/publisher-applications'));
  }, [loading, user, router, pathname]);

  if (loading || !user) return <p className="muted">Loading…</p>;
  if (!profile) return <p className="notice">We could not load your account. Refresh the page and try again.</p>;
  if (profile.status === 'suspended') return <p className="notice">This account has been suspended. Contact Palixia support if you think this is a mistake.</p>;
  if (profile.role !== 'admin') return <div className="empty"><div><b>Admin access only.</b><p>This page is available to Palixia administrators.</p></div><Link className="btn" href="/">Return to Palixia</Link></div>;

  return <PublisherApplicationsPanel />;
}
