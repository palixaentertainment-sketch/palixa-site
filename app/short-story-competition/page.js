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
        .competition-page{--cmp-lav:var(--lav);--cmp-purple:var(--brand);--cmp-deep:#281936;max-width:720px;margin:0 auto;padding:16px 16px calc(var(--nav-h,76px) + 90px);color:var(--fg);background:var(--bg)}
        .competition-hero{position:relative;isolation:isolate;overflow:hidden;margin:0;border-radius:26px;color:#fff;background:radial-gradient(ellipse at 88% 12%,rgba(184,145,255,.30),transparent 38%),linear-gradient(125deg,#17111F 0%,#281936 56%,#4A2A65 100%)}
        .competition-hero-inner{position:relative;z-index:1;min-height:0;display:flex;flex-direction:column;align-items:flex-start;padding:30px 22px 26px}
        .competition-kicker{margin:0 0 18px;color:#e5d6ff;font-size:10px;font-weight:800;letter-spacing:.16em}
        .competition-edition{display:inline-flex;align-items:center;gap:7px;margin:0 0 15px;padding:7px 11px;border:1px solid rgba(167,139,250,.55);border-radius:99px;background:rgba(167,139,250,.12);color:var(--cmp-lav);font-size:10px;font-weight:800;letter-spacing:.1em}
        .competition-hero h1{max-width:560px;font-family:var(--read,Georgia,serif);font-size:38px;line-height:1.08;letter-spacing:-.04em;font-weight:700}
        .competition-hero h1 span{color:var(--cmp-lav);white-space:nowrap}
        .competition-lead{max-width:490px;margin-top:13px;color:#e9def8;font-size:14px;line-height:1.65}
        .competition-hero-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:21px}
        .competition-primary,.competition-secondary{min-height:50px;display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:0 17px;border-radius:14px;font-size:13px;font-weight:800;transition:transform .18s ease,background .18s ease}
        .competition-primary{background:#fff;color:#321456}
        .competition-secondary{border:1px solid rgba(255,255,255,.42);background:rgba(255,255,255,.08);color:#fff}
        .competition-primary:hover,.competition-secondary:hover{transform:translateY(-2px)}
        .competition-open-label{display:flex;align-items:center;gap:7px;margin-top:17px;color:#e6dcf4;font-size:12px}
        .competition-open-label span{color:var(--cmp-lav)}
        .competition-orbit{position:absolute;z-index:-1;border:1px solid rgba(226,207,255,.15);border-radius:50%;pointer-events:none}
        .competition-orbit-one{width:260px;height:260px;right:-70px;top:55px}
        .competition-orbit-two{width:390px;height:390px;right:-135px;top:-12px}
        .competition-countdown{display:flex;align-items:center;gap:14px;margin:12px 0;padding:14px 16px;border:1px solid var(--line);border-radius:16px;background:var(--surface)}
        .competition-countdown-number{width:48px;height:48px;flex:none;display:grid;place-items:center;border-radius:13px;background:var(--soft);color:var(--accent);font-family:var(--read,Georgia,serif);font-size:23px;font-weight:800}
        .competition-countdown strong,.competition-countdown small{display:block}
        .competition-countdown strong{font-size:13px;color:var(--fg)}
        .competition-countdown small{margin-top:2px;color:var(--muted);font-size:12px}
        .competition-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0 0}
        .competition-fact{min-width:0;display:flex;flex-direction:column;gap:4px;padding:13px 14px;border:1px solid var(--line);border-radius:16px;background:var(--surface)}
        .competition-fact-label{color:var(--muted);font-size:9px;font-weight:800;letter-spacing:.11em}
        .competition-fact strong{font-family:var(--read,Georgia,serif);font-size:21px;line-height:1.2;color:var(--fg)}
        .competition-fact>span:last-child{color:var(--muted);font-size:11px}
        .competition-section{margin:42px 0 0}
        .competition-section-kicker{margin-bottom:8px;color:var(--accent);font-size:10px;font-weight:800;letter-spacing:.14em}
        .competition-section h2,.competition-how h2,.competition-bottom h2{font-family:var(--read,Georgia,serif);font-size:29px;line-height:1.12;letter-spacing:-.035em;font-weight:700}
        .competition-intro{display:grid;grid-template-columns:1fr;gap:12px;padding-bottom:26px;border-bottom:1px solid var(--line)}
        .competition-intro>p{max-width:620px;color:var(--muted);font-size:14px;line-height:1.75}
        .competition-section-heading{margin-bottom:15px}
        .competition-section-heading>p:last-child{margin-top:8px;color:var(--muted);font-size:13px;line-height:1.65}
        .competition-rules{display:grid;grid-template-columns:1fr;gap:9px}
        .competition-rule{display:flex;gap:12px;align-items:flex-start;min-height:0;padding:14px;border:1px solid var(--line);border-radius:18px;background:var(--surface)}
        .competition-rule-number{width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;border-radius:12px;background:var(--soft);color:var(--accent);font-size:12px;font-weight:800}
        .competition-rule h3{margin:1px 0 4px;font-size:14px;font-weight:800}
        .competition-rule p{color:var(--muted);font-size:12px;line-height:1.65}
        .competition-how{margin:42px 0 0;padding:20px 16px;border:1px solid var(--line);border-radius:22px;background:var(--surface)}
        .competition-how-copy{max-width:560px}
        .competition-how-copy>p:last-child{margin-top:8px;color:var(--muted);font-size:13px;line-height:1.65}
        .competition-steps{display:grid;gap:0;margin:17px 0}
        .competition-steps li{display:flex;gap:12px;align-items:flex-start;padding:13px 0;border-bottom:1px solid var(--line)}
        .competition-steps li>span{width:30px;flex:0 0 30px;color:var(--accent);font-size:11px;font-weight:800;padding-top:2px}
        .competition-steps p{font-size:13px;line-height:1.65}
        .competition-submit-note{margin-bottom:14px;color:var(--muted);font-size:12px}
        .competition-signup{background:var(--brand);color:#fff}
        .competition-faq-list{border-top:1px solid var(--line)}
        .competition-faq-list details{padding:14px 2px;border-bottom:1px solid var(--line)}
        .competition-faq-list summary{position:relative;padding-right:24px;cursor:pointer;list-style:none;font-size:13px;font-weight:750}
        .competition-faq-list summary::-webkit-details-marker{display:none}
        .competition-faq-list summary:after{content:'+';position:absolute;right:2px;top:-3px;color:var(--accent);font-size:20px;font-weight:500}
        .competition-faq-list details[open] summary:after{content:'−'}
        .competition-faq-list details p{margin-top:9px;color:var(--muted);font-size:12px;line-height:1.7}
        .competition-bottom{margin:42px 0 0;padding:27px 19px;text-align:center;border-radius:26px;background:radial-gradient(ellipse at 90% 0%,rgba(185,145,255,.22),transparent 45%),linear-gradient(135deg,#241044,#4a1c7c);color:#fff}
        .competition-bottom .competition-section-kicker{color:var(--cmp-lav)}
        .competition-bottom h2{max-width:560px;margin:0 auto;font-size:27px}
        .competition-bottom>p:not(.competition-section-kicker){margin-top:10px;color:#d9c9ed;font-size:12px}
        .competition-bottom a{display:inline-flex;gap:7px;margin-top:15px;color:var(--cmp-lav);font-size:13px;font-weight:800}
        .competition-sticky{position:fixed;left:12px;right:12px;bottom:calc(var(--nav-h,76px) + 10px);z-index:24;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 13px;border:1px solid var(--line);border-radius:16px;background:var(--bg);box-shadow:0 10px 35px rgba(26,12,48,.18);opacity:0;visibility:hidden;transform:translateY(10px);transition:opacity .2s ease,transform .2s ease,visibility .2s}
        .competition-sticky.is-visible{opacity:1;visibility:visible;transform:translateY(0)}
        .competition-sticky div{min-width:0}
        .competition-sticky strong,.competition-sticky span{display:block}
        .competition-sticky strong{font-size:12px;color:var(--fg)}
        .competition-sticky span{margin-top:2px;color:var(--muted);font-size:10px}
        .competition-sticky a{flex:none;display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 14px;border-radius:12px;background:var(--accent);color:#fff;font-size:12px;font-weight:800}
        @media(min-width:600px){
          .competition-page{padding:22px 16px calc(var(--nav-h,76px) + 90px)}
          .competition-hero-inner{padding:44px 40px 38px}
          .competition-hero h1{font-size:52px}
          .competition-facts{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
          .competition-fact{padding:14px}
          .competition-section{margin-top:52px}
          .competition-intro{grid-template-columns:.9fr 1.1fr;gap:28px}
          .competition-rules{grid-template-columns:repeat(2,minmax(0,1fr))}
          .competition-how{margin-top:52px;padding:28px}
          .competition-bottom{margin-top:52px;padding:36px 28px}
          .competition-bottom h2{font-size:32px}
          .competition-sticky{left:50%;right:auto;width:min(680px,calc(100% - 32px));transform:translate(-50%,10px)}
          .competition-sticky.is-visible{transform:translate(-50%,0)}
        }
        @media(prefers-reduced-motion:reduce){.competition-primary,.competition-secondary,.competition-sticky{transition:none}}
      `}</style>
    </>
  );
}
