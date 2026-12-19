'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import '../palixia-contest.css';

const OPENS = new Date(2027, 0, 7);
const CLOSES = new Date(2027, 1, 8);

function getContestState() {
  const now = new Date();
  if (now < OPENS) return { phase: 'upcoming', days: Math.ceil((OPENS - now) / 86400000) };
  if (now < CLOSES) return { phase: 'open', days: Math.ceil((CLOSES - now) / 86400000) };
  return { phase: 'closed', days: 0 };
}

export default function ShortStoryCompetitionPage() {
  const [contest, setContest] = useState({ phase: 'upcoming', days: null });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const update = () => setContest(getContestState());
    update();
    const timer = window.setInterval(update, 60 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function copyTag() {
    const tag = 'Short Story Competition';
    try {
      await navigator.clipboard.writeText(tag);
      setCopied(true);
    } catch {
      const field = document.createElement('textarea');
      field.value = tag;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const success = document.execCommand('copy');
      document.body.removeChild(field);
      setCopied(success);
    }
    window.setTimeout(() => setCopied(false), 2000);
  }

  const isOpen = contest.phase === 'open';
  const isClosed = contest.phase === 'closed';
  const countdownLabel = isClosed
    ? 'Submissions are closed'
    : isOpen
      ? 'days left to enter'
      : 'days until submissions open';

  function scrollToEntry(event) {
    event.preventDefault();
    document.getElementById('ps-how')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <main className="ps">
      <div className="ps-wrap">
        <div className="ps-hero">
          <img
            className="ps-banner"
            src="/images/january-short-stories.webp"
            alt="January Short Stories, Palixia Short Story Competition, first place $100 USD"
            width="1200"
            height="800"
          />
          <div className="ps-info">
            <p className="ps-hook">Have a story worth sharing?</p>
            <div className="ps-count" aria-live="polite">
              <span className="n" id="ps-days">{contest.days === null ? '—' : contest.days}</span>
              <span className="l" id="ps-days-label">{countdownLabel}</span>
            </div>
            <div className="ps-btns">
              <a className="btn solid" id="ps-hero-cta" href="#ps-how" onClick={scrollToEntry}>How to enter</a>
              <Link className="btn outline" href="/signup">Join Palixia free</Link>
            </div>
          </div>
        </div>

        <section className="ps-first">
          <dl className="facts">
            <div><dt>Prize</dt><dd>$100<small>for the winning story</small></dd></div>
            <div><dt>Length</dt><dd>1,000 to 5,000<small>words, in English</small></dd></div>
            <div><dt>Opens</dt><dd>7 January<small>2027</small></dd></div>
            <div><dt>Closes</dt><dd>7 February<small>2027</small></dd></div>
          </dl>
          <ol className="timeline">
            <li><strong>7 January: submissions open</strong><span>Publish your story on Palixia with the contest tag.</span></li>
            <li><strong>7 February: submissions close</strong><span>Stories tagged after this date aren't counted.</span></li>
            <li><strong>Winner announcement: date to be announced</strong><span>The winner will be announced on Palixia and on our X (@PALIXIANOVEL) and TikTok pages.</span></li>
          </ol>
        </section>

        <section id="ps-how">
          <h2>How to enter</h2>
          <p className="ps-lead">You enter by publishing your story on Palixia. There is no form and no fee.</p>
          <ol className="steps">
            <li><div><b>Make a free Palixia account,</b> or sign in to the one you have.</div></li>
            <li><div><b>Write or finish one original story</b> of 1,000 to 5,000 words, in English. It must not have been published anywhere before.</div></li>
            <li><div><b>Publish it on Palixia</b> between 7 January and 7 February, and add this exact tag:
              <div className="tag"><code>Short Story Competition</code><button type="button" onClick={copyTag}>{copied ? 'Copied' : 'Copy tag'}</button></div>
              <small className="note">Use the tag exactly as shown.</small></div></li>
          </ol>
        </section>

        <section id="ps-rules">
          <h2>The rules</h2>
          <p>Entries that break a rule may not be considered.</p>
          <ul className="rules">
            <li><b>One entry per writer</b><span>If you tag more than one story, only your first counts.</span></li>
            <li><b>Original work only</b><span>The story must be yours and unpublished, including on other sites and social media.</span></li>
            <li><b>No AI tools</b><span>Don't use AI to write, edit or polish any part of your story. Entries found to break this rule are disqualified. If you're unsure whether a tool is permitted, contact info@palixia.com before submitting.</span></li>
            <li><b>English, 1,000 to 5,000 words</b><span>Titles and author notes don't count toward the total.</span></li>
            <li><b>Open to writers anywhere in the world</b><span>Any writer, anywhere in the world, with a free Palixia account.</span></li>
          </ul>
        </section>

        <section>
          <h2>Your story stays yours</h2>
          <p>You keep full rights to your story. Entering doesn't transfer ownership to Palixia.</p>
          <h3>How we judge</h3>
          <p>Eligible entries will be considered for originality, voice and craft.</p>
          <h3>How the prize is paid</h3>
          <p>Palixia will contact the winning writer directly after the announcement to arrange payment. Payment details and timing will be confirmed with the winner.</p>
        </section>

        <section>
          <h2>Questions</h2>
          <details><summary>Can I enter from outside my country?</summary><p>Yes. The competition is open to writers anywhere in the world.</p></details>
          <details><summary>Can I enter a story I've posted elsewhere?</summary><p>No. The story must be unpublished before you post it on Palixia for this competition.</p></details>
          <details><summary>Can I submit more than one story?</summary><p>No. Each writer may enter one story.</p></details>
          <details><summary>Can I use AI to write or edit my story?</summary><p>No. AI tools can't be used at any stage of writing your entry.</p></details>
          <details><summary>What language should I write in?</summary><p>English.</p></details>
          <details><summary>When do submissions close?</summary><p>On 7 February 2027.</p></details>
        </section>

        <div className="ps-close">
          <h2>We can't wait to read what you write.</h2>
          <p>Pick your idea now. On 7 January, publish it and add the tag.</p>
          <Link className="btn solid" href="/signup">Create your free account</Link>
        </div>
      </div>

      {!isClosed && (
        <div className="ps-sticky">
          <p><strong>$100 short story prize</strong><span>{isOpen ? 'Closes 7 February' : 'Opens 7 January'}</span></p>
          {isOpen
            ? <Link className="btn solid" href="/signup">Enter now</Link>
            : <a className="btn solid" href="#ps-how" onClick={scrollToEntry}>Remind me</a>}
        </div>
      )}
    </main>
  );
}
