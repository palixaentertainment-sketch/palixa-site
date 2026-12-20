import PublisherApplicationForm from '@/components/PublisherApplicationForm';

export const metadata = {
  title: 'Publisher Partnerships',
  description: 'Explore Palixia Publisher Partnerships and apply to introduce selected books from your publishing catalogue to Palixia readers.',
};

const steps = [
  { number: '01', title: 'You choose the books', text: 'Your publishing house selects the titles it wants to introduce on Palixia.' },
  { number: '02', title: 'We review the application', text: 'We review your publishing details, selected titles and confirmation of digital rights.' },
  { number: '03', title: 'We agree the terms', text: 'Before anything goes live, both sides confirm the titles, chapters, duration and permissions in writing.' },
  { number: '04', title: 'Readers discover your books', text: 'We prepare the approved previews, create your publisher page and provide available reading insights.' },
];

export default function PublisherPartnershipsPage() {
  return (
    <div className="publisher-page stack">
      <section className="publisher-hero">
        <p className="publisher-eyebrow">PALIXIA · PUBLISHER PARTNERSHIPS</p>
        <h1>Bring your books to another reading space.</h1>
        <p className="publisher-hero-copy">
          Palixia is opening applications to publishing houses interested in introducing selected titles from their catalogues to readers on our platform.
        </p>
        <p className="publisher-hero-note">Your publishing house chooses the books. We work with you on the chapters and presentation.</p>
        <a className="btn publisher-hero-button" href="#publisher-application">Apply to become a publishing partner <span aria-hidden="true">→</span></a>
      </section>

      <section className="publisher-intro stack">
        <p className="mono">THE IDEA</p>
        <h2 className="h2">An additional way for readers to discover your catalogue.</h2>
        <p>Publishers build catalogues across authors, genres and publication periods. Palixia offers another digital reading space where selected books can meet readers who may not have discovered them yet.</p>
        <p>We welcome applications featuring both recent releases and previously published books. Your team decides which titles to put forward; there is no requirement to submit older or backlist titles.</p>
        <p>The partnership is designed to complement your existing sales and distribution channels, not replace them.</p>
      </section>

      <section className="publisher-benefits">
        <div className="publisher-section-heading">
          <p className="mono">WHAT THE PARTNERSHIP INCLUDES</p>
          <h2 className="h2">A proper presence for your publishing house.</h2>
        </div>
        <div className="publisher-benefit-grid">
          <article className="publisher-benefit"><span className="publisher-benefit-number">01</span><h3>Official partner profile</h3><p>A dedicated publisher page with your name, logo, description and the titles you partner with us to feature.</p></article>
          <article className="publisher-benefit"><span className="publisher-benefit-number">02</span><h3>Book discovery</h3><p>Approved book covers, synopses, author names and free chapter previews presented to Palixia readers.</p></article>
          <article className="publisher-benefit"><span className="publisher-benefit-number">03</span><h3>Links to full editions</h3><p>Where available, readers can follow a link to your official purchase or distribution page after the preview.</p></article>
          <article className="publisher-benefit"><span className="publisher-benefit-number">04</span><h3>Reading insights</h3><p>Access to available engagement information for your partnered titles during the agreed period.</p></article>
        </div>
      </section>

      <section className="publisher-process stack">
        <div className="publisher-section-heading">
          <p className="mono">HOW IT WORKS</p>
          <h2 className="h2">A straightforward process.</h2>
        </div>
        <div className="publisher-step-list">
          {steps.map((step) => (
            <article className="publisher-step" key={step.number}>
              <span>{step.number}</span>
              <div><h3>{step.title}</h3><p>{step.text}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="publisher-pilot">
        <p className="mono">PROPOSED PILOT</p>
        <h2 className="h2">Start small. Learn together.</h2>
        <p>We are proposing a manageable first partnership so both sides can assess the experience before considering a wider arrangement.</p>
        <div className="publisher-pilot-grid">
          <div><strong>90 days</strong><span>Proposed pilot period</span></div>
          <div><strong>Up to 3</strong><span>Publisher-selected titles</span></div>
          <div><strong>Up to 5</strong><span>Free chapters per title</span></div>
          <div><strong>No fee</strong><span>Initial Standard pilot participation</span></div>
        </div>
        <p className="publisher-pilot-footnote">These are proposed starting terms, not automatic conditions. The final number of titles, chapters and duration will be agreed with each publisher in writing. The proposed arrangement is non-exclusive, and the publisher retains its rights.</p>
      </section>

      <section className="publisher-rights stack">
        <p className="mono">RIGHTS AND CONTROL</p>
        <h2 className="h2">Your catalogue remains yours.</h2>
        <ul>
          <li>Your publishing house selects the titles and chapters it wants to submit.</li>
          <li>Copyright and ownership remain with the relevant rightsholder.</li>
          <li>Palixia only displays material covered by written permission.</li>
          <li>Agreed chapters beyond the free preview remain unavailable on Palixia.</li>
          <li>You can request corrections or removal under the agreed process.</li>
        </ul>
        <p>Submitting an application does not automatically approve a partnership or grant Palixia permission to publish any material. A separate written agreement is required before a title goes live.</p>
      </section>

      <section className="publisher-application stack" id="publisher-application">
        <div className="publisher-section-heading">
          <p className="mono">OPEN APPLICATIONS</p>
          <h2 className="h2">Tell us about your publishing house.</h2>
          <p>Applications are open to publishing houses. An authorised representative should complete the form. Palixia will review each application and contact you about the next steps.</p>
        </div>
        <PublisherApplicationForm />
      </section>
    </div>
  );
}
