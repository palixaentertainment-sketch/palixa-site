import PublisherApplicationForm from '@/components/PublisherApplicationForm';

export const metadata = {
  title: 'Publisher Partnerships',
  description: 'Introduce selected books from your publishing house to readers on Palixia.',
};

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const Check = () => (
  <i className="publisher-check-icon" aria-hidden="true">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12l5 5L20 7" />
    </svg>
  </i>
);

const Icon = ({ children }) => <div className="publisher-feature-icon" aria-hidden="true">{children}</div>;

export default function PublisherPartnershipsPage() {
  return (
    <div className="publisher-design">
      <div className="publisher-design-page">
        <header className="publisher-design-hero">
          <p className="publisher-design-tag">Publisher partnerships</p>
          <h1>Bring your books to another reading space.</h1>
          <p>Palixia is opening applications to publishing houses. Introduce selected titles to readers on our platform.</p>
          <a href="#publisher-application" className="publisher-design-button publisher-design-button-gold">Apply as a publisher <Arrow /></a>
        </header>

        <div className="publisher-design-stats">
          <div className="publisher-design-card"><div className="publisher-design-number">90 days</div><div className="publisher-design-label">pilot period</div></div>
          <div className="publisher-design-card"><div className="publisher-design-number">Up to 3</div><div className="publisher-design-label">titles</div></div>
          <div className="publisher-design-card"><div className="publisher-design-number">No fee</div><div className="publisher-design-label">to join</div></div>
        </div>

        <section className="publisher-design-section">
          <p className="publisher-design-eyebrow">Rights and control</p>
          <h2>Your catalogue stays yours.</h2>
          <div className="publisher-design-list">
            <div className="publisher-design-check"><Check />You choose the titles and chapters we show.</div>
            <div className="publisher-design-check"><Check />Copyright and ownership remain with you.</div>
            <div className="publisher-design-check"><Check />Nothing is displayed without your written permission.</div>
            <div className="publisher-design-check"><Check />Request corrections or removal at any time.</div>
          </div>
        </section>

        <section className="publisher-design-section">
          <p className="publisher-design-eyebrow">What you get</p>
          <h2>A proper presence for your publishing house.</h2>
          <div className="publisher-design-grid">
            <article className="publisher-design-card">
              <Icon><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.6 1.8-2.2 3-2.2s2.4.6 3 2.2M15 10h3M15 14h3"/></svg></Icon>
              <b>Partner profile</b><span>Your name, logo and chosen titles on one page.</span>
            </article>
            <article className="publisher-design-card">
              <Icon><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h6a2 2 0 012 2v12a2 2 0 00-2-2H4zM20 5h-6a2 2 0 00-2 2v12a2 2 0 012-2h6z"/></svg></Icon>
              <b>Book discovery</b><span>Covers, synopses and free chapter previews.</span>
            </article>
            <article className="publisher-design-card">
              <Icon><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg></Icon>
              <b>Links to buy</b><span>Readers can follow a link to your store.</span>
            </article>
            <article className="publisher-design-card">
              <Icon><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg></Icon>
              <b>Reading insights</b><span>See engagement on your titles during the pilot.</span>
            </article>
          </div>
        </section>

        <section className="publisher-design-section">
          <p className="publisher-design-eyebrow">How it works</p>
          <h2>Four steps to go live.</h2>
          <div className="publisher-design-steps">
            <div className="publisher-design-step"><i>1</i><div><b>Choose your books</b><span>Pick up to three titles to introduce.</span></div></div>
            <div className="publisher-design-step"><i>2</i><div><b>We review your application</b><span>We check your details, titles and rights.</span></div></div>
            <div className="publisher-design-step"><i>3</i><div><b>Agree the terms</b><span>Confirm chapters, duration and permissions in writing.</span></div></div>
            <div className="publisher-design-step"><i>4</i><div><b>Readers discover your books</b><span>We set up your profile and go live.</span></div></div>
          </div>
        </section>

        <aside className="publisher-design-note">
          <b>Start small. Learn together.</b>
          <span>The pilot is a proposed first partnership. It is non-exclusive, and final terms are agreed with each publisher in writing.</span>
        </aside>

        <section className="publisher-design-section publisher-design-faq">
          <h2>Questions</h2>
          <details><summary>Does applying guarantee approval?<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><p>No. An application is not an approval and gives Palixia no permission to publish. A separate written agreement comes before any title goes live.</p></details>
          <details><summary>Who owns the content?<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><p>You do. Copyright and ownership stay with the rightsholder.</p></details>
          <details><summary>Can I remove a title later?<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><p>Yes. You can ask for corrections or removal at any time.</p></details>
        </section>

        <section className="publisher-design-cta">
          <h2>Ready to apply?</h2>
          <p>Tell us about your publishing house and choose up to three books.</p>
          <a href="#publisher-application" className="publisher-design-button publisher-design-button-gold">Start application <Arrow /></a>
        </section>

        <section className="publisher-design-form" id="publisher-application">
          <div className="publisher-design-form-intro">
            <p className="publisher-design-eyebrow">Publisher application</p>
            <h2>Tell us about your publishing house.</h2>
          </div>
          <PublisherApplicationForm />
        </section>
      </div>
    </div>
  );
}
