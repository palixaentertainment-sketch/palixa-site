import PublisherApplicationForm from '@/components/PublisherApplicationForm';

export const metadata = {
  title: 'Publisher Partnerships',
  description: 'Apply to introduce selected books from your publishing catalogue to Palixia readers.',
};

const benefits = [
  { icon: '▤', title: 'Partner profile', text: 'Your publishing house name, description and selected titles on one page.' },
  { icon: '▣', title: 'Book discovery', text: 'Covers, synopses, author names and free chapter previews.' },
  { icon: '↗', title: 'Links to buy', text: 'Readers can follow a link to your official purchase or distribution page.' },
  { icon: '▥', title: 'Reading insights', text: 'See available engagement information for your titles during the pilot.' },
];

const steps = [
  { title: 'Choose your books', text: 'Pick up to three titles your publishing house wants to introduce.' },
  { title: 'We review your application', text: 'We check your details, selected titles and digital rights.' },
  { title: 'Agree the terms', text: 'Confirm the chapters, duration and permissions in writing.' },
  { title: 'Readers discover your books', text: 'We prepare the approved previews and your publisher profile.' },
];

const faqs = [
  { question: 'Does applying guarantee approval?', answer: 'No. Every application is reviewed. Applying does not give Palixia permission to publish your books. A separate written agreement is required before anything goes live.' },
  { question: 'Who owns the content?', answer: 'The relevant rightsholder keeps copyright and ownership. The partnership is non-exclusive.' },
  { question: 'Can we choose which chapters appear?', answer: 'Yes. Your publishing house selects the titles and chapters. The proposed pilot starts with up to five free chapters per title, subject to written agreement.' },
  { question: 'Can we request a correction or removal?', answer: 'Yes. You can request corrections or removal under the process agreed with Palixia.' },
];

export default function PublisherPartnershipsPage() {
  return (
    <div className="publisher-page">
      <div className="publisher-page-inner">
        <section className="publisher-hero">
          <p className="publisher-tag">Publisher partnerships</p>
          <h1>Bring your books to another reading space.</h1>
          <p className="publisher-hero-copy">Palixia is opening applications to publishing houses. Introduce selected titles to readers on our platform.</p>
          <a href="#publisher-application" className="publisher-action publisher-action-gold">Apply as a publisher <span aria-hidden="true">→</span></a>
        </section>

        <div className="publisher-stats">
          <div className="publisher-stat"><strong>90 days</strong><span>Proposed pilot</span></div>
          <div className="publisher-stat"><strong>Up to 3</strong><span>Selected titles</span></div>
          <div className="publisher-stat"><strong>No fee</strong><span>To join the pilot</span></div>
        </div>

        <section className="publisher-content-section">
          <p className="publisher-eyebrow">Rights and control</p>
          <h2>Your catalogue stays yours.</h2>
          <div className="publisher-check-list">
            <p><span aria-hidden="true">✓</span>Your publishing house chooses the titles and chapters we show.</p>
            <p><span aria-hidden="true">✓</span>Copyright and ownership remain with the relevant rightsholder.</p>
            <p><span aria-hidden="true">✓</span>Nothing is displayed without your written permission.</p>
            <p><span aria-hidden="true">✓</span>Request corrections or removal under the agreed process.</p>
          </div>
        </section>

        <section className="publisher-content-section">
          <p className="publisher-eyebrow">What you get</p>
          <h2>A proper presence for your publishing house.</h2>
          <div className="publisher-benefit-grid">
            {benefits.map((benefit) => <article className="publisher-benefit-card" key={benefit.title}><span className="publisher-benefit-icon" aria-hidden="true">{benefit.icon}</span><h3>{benefit.title}</h3><p>{benefit.text}</p></article>)}
          </div>
        </section>

        <section className="publisher-content-section">
          <p className="publisher-eyebrow">How it works</p>
          <h2>Four steps to go live.</h2>
          <div className="publisher-timeline">
            {steps.map((step, index) => <article className="publisher-timeline-step" key={step.title}><span>{index + 1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></article>)}
          </div>
        </section>

        <aside className="publisher-note">
          <h2>Start small. Learn together.</h2>
          <p>The pilot is a proposed first partnership. It is non-exclusive, includes up to five free chapters per selected title, and is subject to a separate written agreement. Final terms are agreed with each publisher.</p>
        </aside>

        <section className="publisher-content-section publisher-faq">
          <h2>Questions</h2>
          {faqs.map((faq) => <details key={faq.question}><summary>{faq.question}<span aria-hidden="true">⌄</span></summary><p>{faq.answer}</p></details>)}
        </section>

        <section className="publisher-application" id="publisher-application">
          <div className="publisher-application-intro">
            <p className="publisher-eyebrow">Open applications</p>
            <h2>Ready to apply?</h2>
            <p>Tell us about your publishing house and choose up to three books. Applications are reviewed by the Palixia team.</p>
          </div>
          <PublisherApplicationForm />
        </section>
      </div>
    </div>
  );
}
