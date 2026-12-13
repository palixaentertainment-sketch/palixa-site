'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

const GIFT_AMOUNTS = [50, 100, 200];

export default function TipAuthor({ authorName, authorId, authorAvatar = null, bookId = null, compact = false }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [balance, setBalance] = useState(null);
  const [amount, setAmount] = useState(50);
  const [customAmount, setCustomAmount] = useState('');
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [balanceError, setBalanceError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const giftAmount = customAmount.trim() ? Number(customAmount) : amount;
  const validGiftAmount = Number.isSafeInteger(giftAmount) && giftAmount > 0;
  const insufficient = balance !== null && validGiftAmount && giftAmount > balance;

  useEffect(() => {
    if (!open || !user) return;
    let active = true;
    setLoadingBalance(true);
    setBalanceError(false);
    supabase.from('reader_spark_balances').select('sparks_balance').eq('reader_id', user.id).maybeSingle()
      .then(({ data, error: fetchError }) => {
        if (!active) return;
        if (fetchError) {
          setBalanceError(true);
          setBalance(null);
        } else {
          setBalance(Number(data?.sparks_balance || 0));
        }
        setLoadingBalance(false);
      });
    return () => { active = false; };
  }, [open, user, retryKey]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !sending) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, sending]);

  async function sendGift() {
    setNotice('');
    setError('');
    const gift = giftAmount;
    if (!Number.isSafeInteger(gift) || gift < 1) { setError('Choose a valid whole number of Sparks.'); return; }
    if (balance === null) { setError('Your balance is not ready yet.'); return; }
    if (gift > balance) { setError('You need more Sparks to send this amount.'); return; }
    if (!user) { setError('Log in to send Sparks.'); return; }
    setSending(true);
    try {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      const reference = 'PLXTIP_' + Array.from(bytes).map((v) => v.toString(16).padStart(2, '0')).join('');
      const { data, error: rpcError } = await supabase.rpc('send_author_sparks', {
        p_author_id: authorId, p_book_id: bookId, p_sparks: gift, p_reference: reference,
      });
      if (rpcError) throw rpcError;
      if (!data?.success) throw new Error('Your Sparks could not be sent. Please try again.');
      setBalance((current) => Math.max(0, (current ?? 0) - gift));
      setCustomAmount('');
      setAmount(50);
      setNotice('Sparks sent! Thank you for supporting ' + (authorName || 'the author') + '.');
    } catch (e) {
      const message = e?.message || '';
      if (/Insufficient Sparks balance/i.test(message)) setError('Your Sparks balance has changed. Please refresh your balance and try again.');
      else if (/agreement/i.test(message)) setError('This author has not enabled Sparks support yet.');
      else setError(message || 'Your Sparks could not be sent. Please try again.');
    } finally { setSending(false); }
  }

  return (
    <section className={`tip-author-wrap ${compact ? 'is-compact' : ''}`}>
      {compact ? (
        <>
          <div className="chapter-sparks-head">
            <div className="chapter-sparks-title">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></svg>
              Support the author
            </div>
            <Link className="chapter-sparks-link" href="/sparks">What are Sparks?</Link>
          </div>
          <div className="chapter-sparks-row" aria-label="Choose Sparks amount">
            {GIFT_AMOUNTS.map((value) => (
              <button key={value} type="button" className="chapter-spark-chip" aria-pressed={amount === value && !customAmount}
                onClick={() => { setAmount(value); setCustomAmount(''); setNotice(''); setError(''); }}>{value}</button>
            ))}
            <button type="button" className="chapter-sparks-send" onClick={() => { setOpen(true); setNotice(''); setError(''); setCustomAmount(''); }}>Send Sparks</button>
          </div>
        </>
      ) : (
        <>
          <div className="synopsis-sparks-head">
            <span className="synopsis-sparks-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" /></svg>
            </span>
            <div className="synopsis-sparks-copy">
              <p className="synopsis-sparks-eyebrow">Palixia Sparks</p>
              <h3 className="synopsis-sparks-title">Enjoyed this story?</h3>
              <p className="synopsis-sparks-sub">Support independent authors by sending Sparks.</p>
            </div>
          </div>
          <button type="button" className="synopsis-sparks-button" onClick={() => {
            setOpen(true); setNotice(''); setError(''); setCustomAmount(''); setAmount(50);
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" /></svg>
            Send Sparks
          </button>
        </>
      )}
      {open && (
        <div className="gift-sheet-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !sending) setOpen(false);
        }}>
          <section className="gift-sheet" role="dialog" aria-modal="true" aria-labelledby="gift-sheet-title">
            <div className="gift-sheet-handle" aria-hidden="true" />
            <header className="gift-sheet-header">
              <h2 id="gift-sheet-title">Send Sparks</h2>
              <button type="button" className="gift-sheet-close" onClick={() => setOpen(false)} disabled={sending} aria-label="Close Sparks window">×</button>
            </header>

            <div className="gift-recipient">
              <span className="gift-recipient-avatar" aria-hidden="true">{authorAvatar ? <img src={authorAvatar} alt="" /> : <span>{(authorName || "A").trim().charAt(0).toUpperCase()}</span>}</span>
              <div>
                <span className="gift-recipient-label">A little appreciation for</span>
                <strong>{authorName || 'the author'}</strong>
              </div>
            </div>

            <div className="gift-balance">
              <span aria-hidden="true">✨</span>
              <span>{loadingBalance ? 'Loading your balance…' : balance === null ? 'Your balance is unavailable' : <>Your balance: <strong>{balance.toLocaleString('en-NG')} Sparks</strong></>}</span>
              {balanceError && <button type="button" className="gift-retry" onClick={() => setRetryKey((key) => key + 1)}>Retry</button>}
            </div>

            <div className="gift-amount-heading">Choose Sparks amount</div>
            <div className="gift-amount-grid">
              {GIFT_AMOUNTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`gift-amount-option ${!customAmount && amount === value ? 'selected' : ''}`}
                  aria-pressed={!customAmount && amount === value}
                  onClick={() => { setAmount(value); setCustomAmount(''); setError(''); }}
                  disabled={loadingBalance || balance === null}
                >
                  <span aria-hidden="true">✨</span>
                  <strong>{value.toLocaleString('en-NG')}</strong>
                  <small>Sparks</small>
                </button>
              ))}
            </div>

            <label className="gift-custom-label" htmlFor="gift-custom-amount">Or enter another amount</label>
            <input
              id="gift-custom-amount"
              className="gift-custom-input"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={customAmount}
              onChange={(event) => { setCustomAmount(event.target.value); setError(''); }}
              placeholder="Custom Sparks amount"
              disabled={loadingBalance || balance === null}
            />

            <div className="gift-summary">
              <span>Sparks amount</span>
              <strong>{validGiftAmount ? giftAmount.toLocaleString('en-NG') + ' Sparks' : '—'}</strong>
            </div>

            {insufficient && (
              <div className="gift-insufficient" role="status">
                <span>You need {Math.max(0, giftAmount - balance).toLocaleString('en-NG')} more Sparks for this amount.</span>
                <Link href="/sparks">Buy more Sparks</Link>
              </div>
            )}
            {balance === 0 && !loadingBalance && (
              <div className="gift-insufficient" role="status">
                <span>Your Sparks wallet is empty.</span>
                <Link href="/sparks">Buy Sparks</Link>
              </div>
            )}
            {error && <p className="gift-message error" role="alert">{error}</p>}
            {notice && <p className="gift-message success" role="status">{notice}</p>}

            <div className="gift-sheet-actions">
              <button type="button" className="btn ghost gift-cancel" onClick={() => setOpen(false)} disabled={sending}>Cancel</button>
              <button
                type="button"
                className="btn gift-send"
                onClick={sendGift}
                disabled={sending || loadingBalance || balance === null || !validGiftAmount || insufficient || balance < 1}
              >
                {sending ? 'Sending…' : notice ? 'Send more Sparks' : 'Send Sparks'}
              </button>
            </div>
            <p className="gift-sheet-footnote">Your Sparks are transferred from your wallet to the author when you confirm.</p>
          </section>
        </div>
      )}

      <style jsx>{`
        .tip-author-wrap { width:100%; max-width:100%; padding:.9rem; border:1px solid var(--line); border-radius:14px; background:var(--surface); box-sizing:border-box; }
        .tip-author-wrap.is-compact { padding:0; border:0; border-radius:0; background:transparent; }
        .chapter-sparks-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }
        .chapter-sparks-title { display:flex; align-items:center; gap:8px; color:var(--fg); font-size:14px; font-weight:600; }
        .chapter-sparks-title svg { color:#5b2fb0; }
        :global(.chapter-sparks-link) { color:#5b2fb0; font-size:12px; font-weight:500; text-decoration:none; }
        .chapter-sparks-row { display:flex; align-items:center; gap:8px; margin-top:10px; }
        .chapter-spark-chip { display:flex; align-items:center; justify-content:center; text-align:center; width:48px; height:44px; flex:none; border:1px solid #d4cee6; border-radius:10px; background:#fff; color:#16141f; font-size:14px; font-weight:600; }
        .chapter-spark-chip[aria-pressed="true"] { border:2px solid #5b2fb0; color:#3f1d85; font-weight:700; }
        .chapter-sparks-send { display:flex; align-items:center; justify-content:center; text-align:center; flex:1; min-width:0; height:44px; border:0; border-radius:10px; background:#5b2fb0; color:#fff; font-size:14px; font-weight:600; }
        :global(:root[data-theme="dark"]) .tip-author-wrap.is-compact { background:transparent; border:0; }
        :global(.reader[data-rtheme="dark"]) .chapter-sparks-title { color:#E6E2F0; }
        :global(.reader[data-rtheme="dark"]) .chapter-sparks-title svg { color:#B39DFF; }
        :global(.reader[data-rtheme="dark"] .chapter-sparks-link) { color:#B39DFF; }
        :global(.reader[data-rtheme="dark"]) .chapter-spark-chip { border-color:#5A5275; background:#1E1A30; color:#E6E2F0; }
        :global(.reader[data-rtheme="dark"]) .chapter-spark-chip[aria-pressed="true"] { border-color:#B39DFF; color:#B39DFF; }
        :global(.reader[data-rtheme="dark"]) .chapter-sparks-send { background:#B39DFF; color:#0F0D18; }
        @media(max-width:360px) { .chapter-sparks-row { gap:6px; } .chapter-spark-chip { width:44px; } .chapter-sparks-send { font-size:13px; } }
        .synopsis-sparks-head { display:flex; align-items:flex-start; gap:12px; }
        .synopsis-sparks-icon { display:flex; align-items:center; justify-content:center; width:40px; height:40px; flex:none; border-radius:12px; background:#efe9fc; color:#5b2fb0; }
        .synopsis-sparks-copy { flex:1; min-width:0; }
        .synopsis-sparks-eyebrow { margin:0 0 2px; color:#5b2fb0; font-size:11px; font-weight:700; letter-spacing:.14em; text-transform:uppercase; }
        .synopsis-sparks-title { margin:0 0 2px; color:var(--fg); font-size:17px; font-weight:700; line-height:1.3; }
        .synopsis-sparks-sub { margin:0; color:var(--muted); font-size:14px; line-height:1.45; }
        .synopsis-sparks-button { display:flex; align-items:center; justify-content:center; gap:8px; width:100%; height:48px; margin-top:16px; border:0; border-radius:12px; background:#5b2fb0; color:#fff; font-family:inherit; font-size:16px; font-weight:600; cursor:pointer; }
        .synopsis-sparks-button:focus-visible { outline:3px solid #b9a3ec; outline-offset:2px; }
        :global(:root[data-theme="dark"]) .synopsis-sparks-icon { background:#302344; color:#bda3ff; }
        :global(:root[data-theme="dark"]) .synopsis-sparks-eyebrow { color:#bda3ff; }
        :global(:root[data-theme="dark"]) .synopsis-sparks-button { background:#5b2fb0; color:#fff; }
        .tip-quick-amounts { display:flex; align-items:center; gap:.5rem; margin-top:.8rem; flex-wrap:wrap; }
        .tip-quick-amount { min-width:2.8rem; min-height:2.65rem; padding:.45rem .8rem; border:1px solid var(--line); border-radius:999px; background:var(--surface); color:var(--fg); font-weight:750; }
        .tip-send-sparks { min-height:2.65rem; margin-left:auto; padding:.55rem 1rem; border:0; border-radius:999px; background:#B39DFF; color:#0F0D18; font-weight:750; }
        .tip-author-wrap.is-compact .tip-author-spark { width:2rem; height:2rem; border-radius:9px; background:#eee5fc; color:#6428a8; }
        .gift-sheet-backdrop { position:fixed; inset:0; z-index:1000; display:flex; align-items:flex-end; justify-content:center; padding-top:1rem; background:rgba(18,12,27,.48); backdrop-filter:blur(3px); }
        .gift-sheet { width:min(100%,34rem); max-height:min(92dvh,54rem); overflow-y:auto; overscroll-behavior:contain; padding:1rem 1.25rem calc(1.25rem + env(safe-area-inset-bottom,0px)); border-radius:25px 25px 0 0; background:#fffdf7; color:#241735; box-shadow:0 -12px 45px rgba(20,10,35,.16); }
        .gift-sheet-handle { width:3.5rem; height:.35rem; margin:0 auto 1.1rem; border-radius:99px; background:#e9e1dc; }
        .gift-sheet-header { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding-bottom:1rem; border-bottom:1px solid #eee8e2; }
        .gift-sheet-header h2 { color:#241735; font-family:var(--read,Georgia,serif); font-size:1.7rem; font-weight:700; letter-spacing:-.035em; }
        .gift-sheet-close { display:grid; width:2.8rem; height:2.8rem; flex:none; place-items:center; border-radius:50%; background:#f5eff9; color:#6428a8; font-size:1.8rem; line-height:1; }
        .gift-recipient { display:flex; align-items:center; gap:.8rem; padding:1rem 0 .85rem; }
        .gift-recipient-avatar { display:grid; width:3.15rem; height:3.15rem; flex:none; place-items:center; overflow:hidden; border-radius:50%; background:linear-gradient(145deg,#eee2ff,#d8c3f5); color:#5e269f; font-size:1.15rem; font-weight:750; }\n        .gift-recipient-avatar img { width:100%; height:100%; display:block; object-fit:cover; }
        .gift-recipient > div { display:grid; gap:.12rem; }
        .gift-recipient-label { color:#786c7d; font-size:.76rem; }
        .gift-recipient strong { color:#281a37; font-size:1rem; }
        .gift-balance { display:flex; align-items:center; gap:.5rem; min-height:3.2rem; padding:.7rem .85rem; border-top:1px solid #eee8e2; border-bottom:1px solid #eee8e2; color:#6d5d76; font-size:.9rem; }
        .gift-balance > span:first-child { color:#792ec5; font-size:1.15rem; }
        .gift-balance strong { color:#6725ae; font-weight:800; }
        .gift-retry { margin-left:auto; color:#6725ae; font-size:.8rem; font-weight:750; text-decoration:underline; }
        .gift-amount-heading { margin:1rem 0 .65rem; color:#2a1c34; font-size:.9rem; font-weight:750; }
        .gift-amount-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.65rem; }
        .gift-amount-option { display:grid; min-height:5rem; align-content:center; justify-items:center; gap:.1rem; padding:.65rem; border:1px solid #e9e2e9; border-radius:16px; background:#fff; color:#2b1b39; }
        .gift-amount-option > span { color:#792ec5; font-size:1.05rem; }
        .gift-amount-option strong { font-size:1.05rem; font-weight:800; }
        .gift-amount-option small { color:#7c7080; font-size:.7rem; }
        .gift-amount-option.selected { border:2px solid #702bb8; padding:calc(.65rem - 1px); background:#f7f0ff; box-shadow:0 0 0 3px rgba(112,43,184,.08); }
        .gift-amount-option:disabled { opacity:.5; }
        .gift-custom-label { display:block; margin:.85rem 0 .35rem; color:#6e6274; font-size:.76rem; font-weight:650; }
        .gift-custom-input { width:100%; min-height:2.9rem; padding:.7rem .85rem; border:1px solid #e7dfe8; border-radius:12px; outline:none; background:#fff; color:#281a37; }
        .gift-custom-input:focus { border-color:#8b4ac5; box-shadow:0 0 0 3px rgba(112,43,184,.1); }
        .gift-summary { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-top:.85rem; padding:.85rem 1rem; border-radius:13px; background:#f6f0f7; color:#6d6074; }
        .gift-summary strong { color:#6425a8; font-size:1rem; }
        .gift-insufficient { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:.5rem; margin-top:.7rem; padding:.75rem .85rem; border:1px solid #eadcf7; border-radius:12px; background:#faf6ff; color:#5d4b6a; font-size:.78rem; }
        .gift-insufficient a { color:#6725ae; font-weight:800; text-decoration:underline; }
        .gift-message { margin-top:.7rem; font-size:.8rem; }
        .gift-message.error { color:#b42345; }
        .gift-message.success { color:#237448; }
        .gift-sheet-actions { display:grid; grid-template-columns:minmax(6rem,.72fr) minmax(0,1.5fr); gap:.65rem; margin-top:1rem; padding-top:.9rem; border-top:1px solid #eee8e2; }
        .gift-sheet-actions :global(.btn) { min-height:3.1rem; border-radius:14px; font-weight:750; }
        .gift-sheet-actions :global(.btn.ghost) { border:1px solid #e9e1e9; background:transparent; color:#6c6070; box-shadow:none; }
        .gift-sheet-actions .gift-send { background:linear-gradient(110deg,#702bb8,#4e168e); color:#fff; }
        .gift-sheet-actions .gift-send:disabled { opacity:.45; }
        .gift-sheet-footnote { margin:.65rem 0 0; color:#817585; font-size:.7rem; line-height:1.5; text-align:center; }
        @media(min-width:40rem) {
          .gift-sheet-backdrop { align-items:center; padding:1.5rem; }
          .gift-sheet { border-radius:24px; max-height:90dvh; }
        }
        @media(prefers-reduced-motion:no-preference) {
          .gift-sheet { animation:gift-sheet-in .2s ease-out; }
          @keyframes gift-sheet-in { from { opacity:.8; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
        }
        :global(:root[data-theme="dark"]) .tip-author-wrap { background:var(--surface); border-color:var(--line); }
        :global(:root[data-theme="dark"]) .gift-sheet { background:#1c1525; color:#f5effa; }
        :global(:root[data-theme="dark"]) .gift-sheet-header { border-color:#3d304a; }
        :global(:root[data-theme="dark"]) .gift-sheet-header h2,
        :global(:root[data-theme="dark"]) .gift-recipient strong,
        :global(:root[data-theme="dark"]) .gift-amount-heading { color:#f5effa; }
        :global(:root[data-theme="dark"]) .gift-sheet-close { background:#30223e; color:#dfc8ff; }
        :global(:root[data-theme="dark"]) .gift-balance { border-color:#3d304a; color:#c7b8d2; }
        :global(:root[data-theme="dark"]) .gift-amount-option { border-color:#443650; background:#251c30; color:#f5effa; }
        :global(:root[data-theme="dark"]) .gift-amount-option.selected { border-color:#a978e4; background:#352344; }
        :global(:root[data-theme="dark"]) .gift-custom-input { border-color:#443650; background:#251c30; color:#f5effa; }
        :global(:root[data-theme="dark"]) .gift-summary { background:#30223e; color:#c7b8d2; }
        :global(:root[data-theme="dark"]) .gift-insufficient { border-color:#4a365e; background:#281d36; color:#dfd0ed; }
        :global(:root[data-theme="dark"]) .gift-sheet-actions { border-color:#3d304a; }
        :global(:root[data-theme="dark"]) .gift-sheet-actions :global(.btn.ghost) { border-color:#4a3b56; color:#dfd0ed; }
        :global(:root[data-theme="dark"]) .gift-sheet-footnote { color:#b6a8c2; }
        @media(max-width:380px) {
          .gift-sheet { padding-inline:1rem; }
          .gift-sheet-header h2 { font-size:1.5rem; }
          .gift-amount-option { min-height:4.6rem; }
        }
      `}</style>
    </section>
  );
}
