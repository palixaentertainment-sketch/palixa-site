import Link from 'next/link';
import './publisher-partnerships.css';

import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Publisher Partnerships | Palixia',
  description: 'Introduce selected titles from your publishing catalogue to readers on Palixia.',
  path: '/publisher-partnerships',
});

const Check = () => <span className="pp-check-icon" aria-hidden="true">✓</span>;
const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const Chevron = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;

export default function PublisherPartnershipsPage() {
  return (
    <main className="pp-page">
      <div className="pp-pitch">
        <header className="pp-hero">
          <p className="pp-tag">Publisher partnerships</p>
          <h1>Bring your books to another reading space.</h1>
          <p>Palixia is opening applications to publishing houses. Introduce selected titles to readers on our platform.</p>
          <Link href="/publisher-partnerships/apply" className="pp-btn pp-hero-btn">Apply as a publisher <Arrow /></Link>
        </header>

        <div className="pp-stats">
          <div className="pp-card"><div className="pp-stat-number">90 days</div><div className="pp-stat-label">pilot period</div></div>
          <div className="pp-card"><div className="pp-stat-number">Up to 3</div><div className="pp-stat-label">titles</div></div>
          <div className="pp-card"><div className="pp-stat-number">No fee</div><div className="pp-stat-label">to join</div></div>
        </div>

        <section className="pp-section">
          <p className="pp-eyebrow">Rights and control</p>
          <h2>Your catalogue stays yours.</h2>
          <div className="pp-list">
            <div className="pp-check"><Check />You choose the titles and chapters we show.</div>
            <div className="pp-check"><Check />Copyright and ownership remain with you.</div>
            <div className="pp-check"><Check />Nothing is displayed without your written permission.</div>
            <div className="pp-check"><Check />Request corrections or removal at any time.</div>
          </div>
        </section>

        <section className="pp-section">
          <p className="pp-eyebrow">What you get</p>
          <h2>A proper presence for your publishing house.</h2>
          <div className="pp-grid">
            <article className="pp-card"><div className="pp-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.6 1.8-2.2 3-2.2s2.4.6 3 2.2M15 10h3M15 14h3"/></svg></div><b>Partner profile</b><span>Your name, logo and chosen titles on one page.</span></article>
            <article className="pp-card"><div className="pp-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h6a2 2 0 012 2v12a2 2 0 00-2-2H4zM20 5h-6a2 2 0 00-2 2v12a2 2 0 012-2h6z"/></svg></div><b>Book discovery</b><span>Covers, synopses and free chapter previews.</span></article>
            <article className="pp-card"><div className="pp-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg></div><b>Links to buy</b><span>Readers can follow a link to your store.</span></article>
            <article className="pp-card"><div className="pp-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg></div><b>Reading insights</b><span>See engagement on your titles during the pilot.</span></article>
          </div>
        </section>

        <section className="pp-section">
          <p className="pp-eyebrow">How it works</p>
          <h2>Four steps to go live.</h2>
          <div className="pp-steps">
            <div className="pp-step"><i>1</i><div><b>Choose your books</b><span>Pick up to three titles to introduce.</span></div></div>
            <div className="pp-step"><i>2</i><div><b>We review your application</b><span>We check your details, titles and rights.</span></div></div>
            <div className="pp-step"><i>3</i><div><b>Agree the terms</b><span>Confirm chapters, duration and permissions in writing.</span></div></div>
            <div className="pp-step"><i>4</i><div><b>Readers discover your books</b><span>We set up your profile and go live.</span></div></div>
          </div>
        </section>

        <aside className="pp-note">
          <b>Start small. Learn together.</b>
          <span>The pilot is a proposed first partnership. It is non-exclusive, and final terms are agreed with each publisher in writing.</span>
        </aside>

        <section className="pp-section pp-questions">
          <h2>Questions</h2>
          <details><summary>Does applying guarantee approval? <Chevron /></summary><p>No. An application is not an approval and gives Palixia no permission to publish. A separate written agreement comes before any title goes live.</p></details>
          <details><summary>Who owns the content? <Chevron /></summary><p>You do. Copyright and ownership stay with the rightsholder.</p></details>
          <details><summary>Can I remove a title later? <Chevron /></summary><p>Yes. You can ask for corrections or removal at any time.</p></details>
        </section>

        <section className="pp-cta" id="apply">
          <h2>Ready to apply?</h2>
          <p>Tell us about your publishing house and choose up to three books.</p>
          <Link href="/publisher-partnerships/apply" className="pp-btn">Start application</Link>
        </section>
      </div>
    </main>
  );
}
