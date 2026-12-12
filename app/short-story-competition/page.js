import Link from 'next/link';
import CompetitionExtras from '@/components/CompetitionExtras';

export const metadata = {
  title: 'January Short Story Competition 2027',
  description: 'Enter the Palixia January Short Story Competition. Open to writers worldwide, with a $100 prize. Submissions run from 7 January to 7 February 2027.',
};

const rules = [
  ['Word count', 'Your story must be between 1,000 and 5,000 words.'],
  ['One entry', 'Each writer may submit one story only.'],
  ['Original work', 'Your entry must be your own original work and must not have been published before the competition.'],
  ['No AI use', 'AI tools must not be used at any stage of creating your entry.'],
  ['Language', 'Entries must be written in English.'],
  ['Worldwide', 'The competition is open to writers anywhere in the world.'],
];

export default function ShortStoryCompetitionPage() {
  return (
    <>
      <main className="competition-page">
        <section className="competition-hero" id="competition-top">
          <div className="competition-hero-inner">
            <p className="competition-kicker">PALIXIA PRESENTS · JANUARY 2027</p>
            <p className="competition-edition">THE JANUARY SHORT STORY COMPETITION</p>
            <h1>A story worth sharing could win <span>$100.</span></h1>
            <p className="competition-lead">One original story. A world of readers. Open to writers everywhere.</p>
            <div className="competition-hero-actions">
              <a className="competition-primary" href="#how-to-enter">How to enter <span aria-hidden="true">↓</span></a>
              <Link className="competition-secondary" href="/signup">Join Palixia</Link>
            </div>
            <div className="competition-open-label"><span aria-hidden="true">•</span> Open to writers worldwide</div>
            <div className="competition-orbit competition-orbit-one" aria-hidden="true"></div>
            <div className="competition-orbit competition-orbit-two" aria-hidden="true"></div>
          </div>
        </section>

        <CompetitionExtras />

        <section className="competition-facts" aria-label="Competition details">
          <div className="competition-fact">
            <span className="competition-fact-label">PRIZE</span>
            <strong>$100</strong>
            <span>For the winning story</span>
          </div>
          <div className="competition-fact">
            <span className="competition-fact-label">SUBMISSIONS OPEN</span>
            <strong>7 January</strong>
            <span>2027</span>
          </div>
          <div className="competition-fact">
            <span className="competition-fact-label">SUBMISSIONS CLOSE</span>
            <strong>7 February</strong>
            <span>2027</span>
          </div>
          <div className="competition-fact">
            <span className="competition-fact-label">WORD COUNT</span>
            <strong>1,000–5,000</strong>
            <span>Words per story</span>
          </div>
        </section>

        <section className="competition-section competition-intro">
          <div>
            <p className="competition-section-kicker">YOUR NEXT STORY STARTS HERE</p>
            <h2>Make room for a new voice.</h2>
          </div>
          <p>We’re inviting writers from around the world to share one original short story on Palixia. Bring us a fresh idea, a world we haven’t visited, or a character we won’t forget. Your story should be yours, and it should be new.</p>
        </section>

        <section className="competition-section" id="rules">
          <div className="competition-section-heading">
            <p className="competition-section-kicker">BEFORE YOU ENTER</p>
            <h2>The rules</h2>
            <p>Please read the requirements carefully. Entries that do not meet them may not be considered.</p>
          </div>
          <div className="competition-rules">
            {rules.map(([title, description], index) => (
              <article className="competition-rule" key={title}>
                <span className="competition-rule-number">{String(index + 1).padStart(2, '0')}</span>
                <div><h3>{title}</h3><p>{description}</p></div>
              </article>
            ))}
          </div>
        </section>

        <section className="competition-how" id="how-to-enter">
          <div className="competition-how-copy">
            <p className="competition-section-kicker">SUBMIT YOUR STORY</p>
            <h2>How to enter</h2>
            <p>Entries are submitted on Palixia. You’ll need a free Palixia account to publish your story.</p>
          </div>
          <ol className="competition-steps">
            <li><span>01</span><p>Create or sign in to your free Palixia account.</p></li>
            <li><span>02</span><p>Prepare one original English short story between 1,000 and 5,000 words. It must not have been published before.</p></li>
            <li><span>03</span><p>Publish your story on Palixia during the submission period and include the exact tag <strong>Short Story Competition</strong>.</p></li>
          </ol>
          <div className="competition-submit-note">Submissions open 7 January and close 7 February 2027.</div>
          <Link href="/signup" className="competition-primary competition-signup">Create your free account <span aria-hidden="true">→</span></Link>
        </section>

        <section className="competition-section competition-faq" id="questions">
          <div className="competition-section-heading">
            <p className="competition-section-kicker">GOOD TO KNOW</p>
            <h2>Questions</h2>
          </div>
          <div className="competition-faq-list">
            <details><summary>Can I enter from outside my country?</summary><p>Yes. The competition is open to writers anywhere in the world.</p></details>
            <details><summary>Can I enter a story I’ve posted elsewhere?</summary><p>No. Your entry must be original and previously unpublished.</p></details>
            <details><summary>Can I submit more than one story?</summary><p>No. Each writer may submit one story only.</p></details>
            <details><summary>Can I use AI to write or edit my story?</summary><p>No. AI-generated and AI-assisted writing is not permitted at any stage of creating your entry.</p></details>
            <details><summary>What language should I write in?</summary><p>Entries must be written in English.</p></details>
            <details><summary>When do submissions close?</summary><p>Submissions close on 7 February 2027.</p></details>
          </div>
        </section>

        <section className="competition-bottom">
          <p className="competition-section-kicker">ONE STORY. YOUR VOICE.</p>
          <h2>We can’t wait to read what you write.</h2>
          <p>Palixia · Read · Publish · Connect</p>
          <Link href="/discover">Explore stories on Palixia <span aria-hidden="true">→</span></Link>
        </section>
      </main>
      <style>{`
        .competition-page { color:var(--fg); background:var(--bg); padding-bottom:3rem; }
        .competition-hero { overflow:hidden; position:relative; margin:1.2rem auto 0; width:min(100% - 2rem,72rem); border-radius:18px; color:#fff; background:radial-gradient(ellipse at 82% 18%,rgba(190,155,255,.25),transparent 34%),linear-gradient(120deg,#1c0d37 0%,#351267 58%,#5c2b9d 100%); }
        .competition-hero-inner { min-height:420px; position:relative; z-index:0; display:flex; flex-direction:column; justify-content:center; align-items:flex-start; padding:clamp(2rem,7vw,5.5rem); }
        .competition-kicker,.competition-edition,.competition-section-kicker,.competition-fact-label { font-family:var(--mono); letter-spacing:.12em; font-size:.68rem; font-weight:700; }
        .competition-kicker { color:#d9c8ff; margin-bottom:2.2rem; }
        .competition-edition { color:#d6c0ff; margin-bottom:.8rem; }
        .competition-hero h1 { max-width:780px; font-family:var(--read); font-size:clamp(2.7rem,6.3vw,5.3rem); line-height:1.04; letter-spacing:-.045em; font-weight:600; }
        .competition-hero h1 span { color:#d8c1ff; white-space:nowrap; }
        .competition-lead { max-width:530px; color:#e4d9f4; font-size:1.04rem; margin-top:1.2rem; }
        .competition-hero-actions { display:flex; flex-wrap:wrap; gap:.7rem; margin-top:1.8rem; }
        .competition-primary,.competition-secondary { min-height:46px; display:inline-flex; align-items:center; justify-content:center; gap:.7rem; padding:.75rem 1.15rem; border-radius:8px; font-size:.9rem; font-weight:700; transition:transform .18s ease,background .18s ease; }
        .competition-primary { color:#281044; background:#fff; }
        .competition-secondary { color:#fff; border:1px solid rgba(255,255,255,.45); background:rgba(255,255,255,.08); }
        .competition-primary:hover,.competition-secondary:hover { transform:translateY(-2px); }
        .competition-open-label { display:flex; align-items:center; gap:.5rem; margin-top:1.5rem; color:#e4d9f4; font-size:.82rem; }
        .competition-open-label span { color:#d8c1ff; }
        .competition-orbit { position:absolute; z-index:-1; border:1px solid rgba(221,202,255,.15); border-radius:50%; pointer-events:none; }
        .competition-orbit-one { width:360px; height:360px; right:-65px; top:28px; }
        .competition-orbit-two { width:520px; height:520px; right:-145px; top:-52px; }
        .competition-facts { width:min(100% - 2rem,72rem); margin:1rem auto 0; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); border:1px solid var(--line); border-radius:14px; background:var(--surface); }
        .competition-fact { min-width:0; padding:1.25rem 1.35rem; display:flex; flex-direction:column; gap:.22rem; border-right:1px solid var(--line); }
        .competition-fact:last-child { border-right:0; }
        .competition-fact-label { color:var(--muted); font-size:.6rem; }
        .competition-fact strong { font-family:var(--read); font-size:1.5rem; line-height:1.25; color:var(--fg); }
        .competition-fact > span:last-child { color:var(--muted); font-size:.78rem; }
        .competition-section { width:min(100% - 2rem,64rem); margin:5rem auto 0; }
        .competition-intro { display:grid; grid-template-columns:1fr 1.1fr; gap:3rem; align-items:start; padding-bottom:3.5rem; border-bottom:1px solid var(--line); }
        .competition-section-kicker { color:var(--accent); margin-bottom:.75rem; }
        .competition-section h2,.competition-how h2,.competition-bottom h2 { font-family:var(--read); font-size:clamp(2rem,4vw,3.1rem); line-height:1.12; letter-spacing:-.035em; font-weight:600; }
        .competition-intro > p { color:var(--muted); font-size:1rem; line-height:1.8; max-width:550px; }
        .competition-section-heading { max-width:540px; margin-bottom:1.5rem; }
        .competition-section-heading > p:last-child { color:var(--muted); margin-top:.7rem; }
        .competition-rules { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.8rem; }
        .competition-rule { display:flex; gap:1rem; align-items:flex-start; min-height:120px; padding:1.2rem; border:1px solid var(--line); border-radius:12px; background:var(--surface); }
        .competition-rule-number { flex:0 0 2rem; width:2rem; height:2rem; display:grid; place-items:center; border-radius:8px; background:var(--soft); color:var(--accent); font-family:var(--mono); font-size:.7rem; font-weight:700; }
        .competition-rule h3 { font-size:1rem; margin:.1rem 0 .35rem; }
        .competition-rule p { color:var(--muted); font-size:.88rem; line-height:1.65; }
        .competition-how { width:min(100% - 2rem,64rem); margin:5rem auto 0; padding:clamp(1.4rem,4vw,3rem); border-radius:16px; background:var(--surface); border:1px solid var(--line); }
        .competition-how-copy { max-width:560px; }
        .competition-how-copy > p:last-child { color:var(--muted); margin-top:.75rem; }
        .competition-steps { display:grid; gap:0; margin:1.5rem 0; }
        .competition-steps li { display:flex; gap:1rem; align-items:flex-start; padding:1rem 0; border-bottom:1px solid var(--line); }
        .competition-steps li > span { flex:0 0 2rem; color:var(--accent); font-family:var(--mono); font-size:.75rem; font-weight:700; padding-top:.15rem; }
        .competition-steps p { line-height:1.65; }
        .competition-submit-note { color:var(--muted); font-size:.86rem; margin-bottom:1.2rem; }
        .competition-signup { background:var(--accent); color:#fff; }
        .competition-bottom { width:min(100% - 2rem,72rem); margin:5rem auto 0; padding:3rem 1.5rem; text-align:center; border-radius:16px; background:linear-gradient(135deg,#f4efff,#eee5ff); color:#281044; }
        .competition-bottom .competition-section-kicker { color:#6d28d9; }
        .competition-bottom h2 { max-width:680px; margin:0 auto; }
        .competition-bottom > p:not(.competition-section-kicker) { color:#675579; margin-top:.8rem; }
        .competition-bottom a { display:inline-flex; gap:.5rem; margin-top:1.1rem; color:#5b21b6; font-weight:700; font-size:.9rem; }
        :root[data-theme="dark"] .competition-bottom { background:linear-gradient(135deg,#21172f,#302044); color:#f3ecfc; }
        :global(:root[data-theme="dark"]) .competition-bottom > p:not(.competition-section-kicker) { color:#c4b6d4; }
        :global(:root[data-theme="dark"]) .competition-bottom a { color:#d8c0ff; }
        @media(max-width:700px) {
          .competition-hero { width:calc(100% - 1rem); margin-top:.5rem; border-radius:13px; }
          .competition-hero-inner { min-height:390px; padding:2rem 1.35rem; }
          .competition-kicker { margin-bottom:1.7rem; }
          .competition-orbit-one { width:230px; height:230px; right:-115px; top:80px; }
          .competition-orbit-two { width:340px; height:340px; right:-170px; top:35px; }
          .competition-facts { width:calc(100% - 1rem); grid-template-columns:repeat(2,minmax(0,1fr)); }
          .competition-fact { padding:1rem; }
          .competition-fact:nth-child(2) { border-right:0; }
          .competition-fact:nth-child(-n+2) { border-bottom:1px solid var(--line); }
          .competition-fact strong { font-size:1.25rem; }
          .competition-section,.competition-how { width:calc(100% - 1.5rem); margin-top:3.5rem; }
          .competition-intro { grid-template-columns:1fr; gap:1rem; padding-bottom:2.5rem; }
          .competition-rules { grid-template-columns:1fr; }
          .competition-rule { min-height:0; }
          .competition-bottom { width:calc(100% - 1.5rem); margin-top:3.5rem; }
        }
        @media(prefers-reduced-motion:reduce) { .competition-primary,.competition-secondary { transition:none; } }
      `}</style>
    </>
  );
}
