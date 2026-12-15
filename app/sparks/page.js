'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Guard from '@/components/Guard';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import './sparks-wallet.css';

const PACKAGES = [
  { amount: 100, name: 'Starter' },
  { amount: 200, name: 'Reader' },
  { amount: 300, name: 'Fan' },
  { amount: 500, name: 'Super fan', popular: true },
  { amount: 1000, name: 'Mega fan', wide: true },
];

const numberFormat = new Intl.NumberFormat('en-NG');
const dateFormat = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short' });
const timeFormat = new Intl.DateTimeFormat('en-NG', { hour: '2-digit', minute: '2-digit', hour12: false });

function EyeIcon({ open }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.9 17.9A10.1 10.1 0 0 1 12 19C5.6 19 2 12 2 12a18.5 18.5 0 0 1 5.1-5.9M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2" />
      <path d="M2 2l20 20" />
    </svg>
  );
}

function ActivityIcon({ incoming }) {
  return incoming ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 17L17 7" /><path d="M8 7h9v9" />
    </svg>
  );
}

function activityTitle(entry) {
  if (entry.description) return entry.description;
  if (entry.entry_type === 'purchase_credit') return 'Purchase';
  if (entry.entry_type === 'tip_debit') return 'Sent to author';
  if (entry.entry_type === 'tip_credit') return 'Received from reader';
  if (entry.entry_type === 'refund_credit') return 'Sparks refund';
  return 'Sparks activity';
}

function SparksWallet() {
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState('');
  const [balanceVisible, setBalanceVisible] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const loadWallet = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [balanceResult, historyResult] = await Promise.all([
      supabase.from('reader_spark_balances')
        .select('sparks_balance')
        .eq('reader_id', user.id)
        .maybeSingle(),
      supabase.from('reader_spark_ledger')
        .select('id,entry_type,sparks_amount,description,created_at')
        .eq('reader_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    if (!balanceResult.error) setBalance(Number(balanceResult.data?.sparks_balance || 0));
    if (!historyResult.error) setHistory(historyResult.data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { loadWallet(); }, [loadWallet]);

  const groupedHistory = useMemo(() => {
    const visible = showAll ? history : history.slice(0, 5);
    const groups = [];
    visible.forEach((entry) => {
      const key = new Date(entry.created_at).toLocaleDateString('en-CA');
      let group = groups.find((item) => item.key === key);
      if (!group) {
        group = { key, label: dateFormat.format(new Date(entry.created_at)), entries: [] };
        groups.push(group);
      }
      group.entries.push(entry);
    });
    return groups;
  }, [history, showAll]);

  async function buy(amountNaira) {
    if (busy !== null) return;
    const confirmed = window.confirm(
      'You are about to purchase ' + numberFormat.format(amountNaira) +
      ' Sparks for ₦' + numberFormat.format(amountNaira) + '. Continue to Paystack?'
    );
    if (!confirmed) return;

    setBusy(amountNaira);
    setNotice('');
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (sessionError || !token) throw new Error('Your session has expired. Please sign in again.');

      const response = await fetch('/api/sparks/purchase/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ amountNaira }),
        cache: 'no-store',
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not start your purchase.');
      if (!data.authorizationUrl) throw new Error('Paystack did not return a checkout link.');
      window.location.assign(data.authorizationUrl);
    } catch (error) {
      setNotice(error.message || 'Could not start your purchase.');
      setBusy(null);
    }
  }

  return (
    <main className="spw-page">
      <Link className="spw-back" href="/profile" replace><span aria-hidden="true">←</span> Profile</Link>
      <h1 className="spw-title">Your Sparks</h1>

      <section className={'spw-balance' + (balanceVisible ? ' is-shown' : '')} aria-label="Sparks balance">
        <div className="spw-balance-inner">
          <div className="spw-balance-top">
            <span className="spw-balance-label">Sparks balance</span>
            <button
              className="spw-eye"
              type="button"
              onClick={() => setBalanceVisible((visible) => !visible)}
              aria-label={balanceVisible ? 'Hide balance' : 'Show balance'}
              aria-pressed={balanceVisible}
            >
              <EyeIcon open={balanceVisible} />
            </button>
          </div>
          <div className="spw-amount-row" aria-live="polite">
            <span className="spw-amount">
              {balanceVisible ? (loading ? '…' : numberFormat.format(balance)) : '••••'}
            </span>
            <span className="spw-unit">Sparks</span>
          </div>
          <div className="spw-balance-bottom">
            <span>Private to your account.</span>
            <a className="spw-topup" href="#packages">Top up</a>
          </div>
        </div>
      </section>

      <section className="spw-section" id="packages">
        <div className="spw-section-head">
          <h2>Get more Sparks</h2>
          <p>Send Sparks to authors whose stories you love.</p>
        </div>
        <div className="spw-grid">
          {PACKAGES.map((pack) => (
            <button
              className={'spw-pack' + (pack.popular ? ' popular' : '') + (pack.wide ? ' wide' : '')}
              type="button"
              key={pack.amount}
              onClick={() => buy(pack.amount)}
              disabled={busy !== null}
              aria-label={'Buy ' + numberFormat.format(pack.amount) + ' Sparks for ' + '₦' + numberFormat.format(pack.amount)}
            >
              {pack.wide ? (
                <>
                  <span className="spw-pack-left">
                    <span className="spw-pack-name">{pack.name}</span>
                    <span className="spw-pack-sparks">{numberFormat.format(pack.amount)} Sparks</span>
                  </span>
                  <span className="spw-pack-price">{busy === pack.amount ? 'Opening…' : '₦' + numberFormat.format(pack.amount)}</span>
                </>
              ) : (
                <>
                  <span className="spw-pack-name-row">
                    <span className="spw-pack-name">{pack.name}</span>
                    {pack.popular ? <span className="spw-popular-badge">Popular</span> : null}
                  </span>
                  <span className="spw-pack-sparks">{numberFormat.format(pack.amount)} Sparks</span>
                  <span className="spw-pack-price">{busy === pack.amount ? 'Opening…' : '₦' + numberFormat.format(pack.amount)}</span>
                </>
              )}
            </button>
          ))}
        </div>
        <p className="spw-note">1 Spark = ₦1. Payments are processed securely by Paystack.</p>
        {notice ? <p className="spw-notice" role="alert">{notice}</p> : null}
      </section>

      <section className="spw-section spw-activity" id="activity">
        <div className="spw-activity-head">
          <h2>Activity</h2>
          {history.length > 5 ? (
            <button className="spw-see-all" type="button" onClick={() => setShowAll((value) => !value)}>
              {showAll ? 'Show less' : 'See all ' + history.length}
            </button>
          ) : null}
        </div>

        {loading ? (
          <div className="spw-empty">Loading your activity…</div>
        ) : history.length === 0 ? (
          <div className="spw-empty">Your Sparks purchases and author support will appear here.</div>
        ) : (
          <div className="spw-days">
            {groupedHistory.map((group) => (
              <div className="spw-day" key={group.key}>
                <span className="spw-day-label">{group.label}</span>
                {group.entries.map((entry) => {
                  const outgoing = entry.entry_type === 'tip_debit';
                  const incoming = !outgoing;
                  return (
                    <div className="spw-transaction" key={entry.id}>
                      <span className={'spw-transaction-icon' + (incoming ? ' incoming' : '')}>
                        <ActivityIcon incoming={incoming} />
                      </span>
                      <span className="spw-transaction-info">
                        <span className="spw-transaction-title">{activityTitle(entry)}</span>
                        <span className="spw-transaction-time">{timeFormat.format(new Date(entry.created_at))}</span>
                      </span>
                      <strong className={'spw-transaction-amount' + (incoming ? ' incoming' : '')}>
                        {outgoing ? '−' : '+'}{numberFormat.format(Math.abs(Number(entry.sparks_amount) || 0))}
                      </strong>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </section>

      <Link className="spw-discover" href="/discover">Discover stories to support <span aria-hidden="true">→</span></Link>
    </main>
  );
}

export default function SparksPage() {
  return <Guard><SparksWallet /></Guard>;
}
