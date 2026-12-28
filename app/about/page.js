import Link from 'next/link';
import PublishLink from '@/components/PublishLink';

export const metadata = {
  title: 'About Palixia',
  description: 'Meet Palixia, a free reading and publishing platform for independent stories and the people who love them.',
};

export default function About() {
  return (
    <main className="page wrap about-page">
      <header className="about-intro">
        <p className="about-kicker">READ · PUBLISH · CONNECT</p>
        <h1>About Palixia</h1>
        <h2>Stories deserve to<br />find their readers</h2>
        <p>Palixia is an independent reading and publishing platform built around a simple idea: a good story should have the chance to find its audience, wherever it comes from.</p>
        <p>Palixia grew from a writer’s own experience into a place where writers can share their work and readers can discover stories beyond the familiar.</p>
      </header>

      <section className="about-section">
        <h2>A place for<br />independent storytelling</h2>
        <p>We welcome authors and readers from around the world, including voices from Africa and its diaspora. Palixia is not limited to one region, language of origin or type of perspective. We want independent stories to be discovered across borders.</p>
        <p>Readers can discover books, read chapters, save stories, follow authors and take part in community conversations. Writers can publish their work for free, create an author presence and connect with readers.</p>
      </section>

      <section className="about-section">
        <h2>What matters to us</h2>
        <ul className="about-values">
          <li><strong>Access</strong><span>Reading on Palixia is free.</span></li>
          <li><strong>Opportunity</strong><span>Publishing a story on Palixia is free.</span></li>
          <li><strong>Creator rights</strong><span>Authors retain ownership of their original work.</span></li>
          <li><strong>Discovery</strong><span>We want readers to encounter fresh voices and stories from different places.</span></li>
          <li><strong>Community</strong><span>Reading is better when people can share recommendations and thoughtful conversations.</span></li>
        </ul>
      </section>

      <section className="about-founder">
        <div className="about-founder-heading">
          <span className="about-founder-mark" aria-hidden="true">PO</span>
          <div>
            <p className="about-kicker">THE PERSON BEHIND PALIXIA</p>
            <h2>Meet the founder</h2>
          </div>
        </div>
        <p className="about-founder-caption">Paul Osula, founder of Palixia</p>
        <p>Palixia was started by Paul Osula, a writer from Benin City, Nigeria. Like many independent writers, he understood that writing a story is only part of the journey. Finding readers, sharing your work and building an audience can be just as challenging.</p>
      </section>

      <section className="about-section">
        <h2>Still growing, with<br />readers and writers</h2>
        <p>Palixia is an evolving platform. Features may change as we learn from the people who use it, but our aim remains the same: make it easier to share independent stories and find something worth reading.</p>
        <p>Whether you are here to discover a new author, find your next read, join a conversation or publish a story of your own, you are welcome.</p>
        <p className="about-signoff"><strong>Every story deserves a reader. Yours included.</strong></p>
        <div className="row about-actions">
          <Link className="btn" href="/discover">Explore stories</Link>
          <PublishLink className="btn ghost">Publish your story</PublishLink>
        </div>
      </section>

      <style jsx>{`
        .about-page {
          max-width: 680px;
          gap: 2.5rem;
          padding-top: 1.5rem;
        }
        .about-intro, .about-section {
          display: grid;
          gap: 1rem;
        }
        .about-kicker {
          color: var(--accent);
          font-family: var(--mono);
          font-size: .7rem;
          letter-spacing: .12em;
          line-height: 1.5;
        }
        .about-intro h1 {
          font-family: var(--display);
          font-size: clamp(2rem, 7vw, 2.65rem);
          font-weight: 850;
          letter-spacing: -.045em;
          line-height: 1.05;
        }
        .about-intro h2, .about-section h2 {
          margin: .3rem 0 .25rem;
          font-family: var(--read);
          font-size: clamp(1.8rem, 6vw, 2.35rem);
          font-weight: 650;
          letter-spacing: -.035em;
          line-height: 1.17;
        }
        .about-page p {
          color: var(--muted);
          font-size: 1rem;
          line-height: 1.8;
        }
        .about-page .about-kicker { color: var(--accent); }
        .about-values {
          display: grid;
          gap: 0;
          border-top: 1px solid var(--line);
        }
        .about-values li {
          display: grid;
          gap: .25rem;
          padding: .95rem 0;
          border-bottom: 1px solid var(--line);
        }
        .about-values strong {
          color: var(--fg);
          font-size: 1rem;
        }
        .about-values span {
          color: var(--muted);
          font-size: .95rem;
          line-height: 1.65;
        }
        .about-founder {
          display: grid;
          gap: 1rem;
          padding: 1.5rem;
          border: 1px solid var(--line);
          border-radius: 16px;
          background: var(--surface);
        }
        .about-founder-heading {
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        .about-founder-heading h2 {
          margin-top: .25rem;
          color: var(--fg);
          font-family: var(--read);
          font-size: 1.6rem;
          line-height: 1.2;
        }
        .about-founder-mark {
          display: grid;
          width: 76px;
          height: 76px;
          flex: 0 0 76px;
          place-items: center;
          border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
          border-radius: 50%;
          background: color-mix(in srgb, var(--accent) 13%, var(--surface));
          color: var(--accent);
          font-family: var(--read);
          font-size: 1.35rem;
          font-weight: 700;
          letter-spacing: .04em;
        }
        .about-page .about-founder-caption {
          margin-top: -.5rem;
          color: var(--accent);
          font-size: .82rem;
          font-weight: 650;
        }
        .about-signoff strong { color: var(--fg); }
        .about-actions { margin-top: .35rem; }
        .about-actions :global(.btn) {
          min-height: 2.8rem;
          padding-inline: 1.15rem;
        }
        @media (min-width: 52rem) {
          .about-page { padding-top: 2.5rem; gap: 3rem; }
          .about-founder { padding: 2rem; }
        }
      `}</style>
    </main>
  );
}
