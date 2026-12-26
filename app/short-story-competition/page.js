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
          <h1>Palixia January Short Story Competition</h1>
          <p>Have a story worth sharing?</p>
          <div className="ps-count" aria-live="polite">
            <span className="n">{contest.days === null ? '—' : contest.days}</span>
            <span className="l">{countdownLabel}</span>
          </div>
          <div className="ps-btns">
            <a className="btn primary" href="#ps-how" onClick={scrollToEntry}>{isOpen ? 'How to enter' : 'How to enter'}</a>
            <Link className="btn ghost" href="/signup">Join Palixia free</Link>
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
            <li><strong>14 February: winner announcement</strong><span>The winning story will be announced on Palixia and on our X (@PALIXIANOVEL) and TikTok pages.</span></li>
          </ol>
        </section>

        <section id="ps-how">
          <h2>How to enter</h2>
          <p className="ps-lead">You enter by publishing your story on Palixia. There is no form and no fee.</p>
          <ol className="steps">
            <li><div><b>Make a free Palixia account,</b> or sign in to the one you have.</div></li>
            <li><div><b>Write one complete, standalone original story</b> of 1,000 to 5,000 words, in English. It must be written by you and must never have been published or publicly shared anywhere before submissions open.</div></li>
            <li><div><b>Publish it on Palixia</b> between 7 January and 7 February, and add this exact tag:
              <div className="tag"><code>Short Story Competition</code><button type="button" onClick={copyTag}>{copied ? 'Copied' : 'Copy tag'}</button></div>
              <small className="note">Use the tag exactly as shown.</small></div></li>
          </ol>
        </section>

        <section id="ps-rules">
          <h2>The rules</h2>
          <p>Entries that break a rule may not be considered.</p>
          <ul className="rules">
            <li><b>One entry per writer</b><span>Each writer may enter one story. If you tag more than one, only your first eligible entry will be considered.</span></li>
            <li><b>Original and previously unpublished</b><span>Your entry must be an original work written by you. It must never have been published, posted, uploaded or publicly shared anywhere before submissions open. This includes Palixia, personal blogs, social media, writing platforms, websites and print. Stories published on Palixia before 7 January 2027 are not eligible. A private submission to another competition or publisher does not count as publication if the story was never publicly released.</span></li>
            <li><b>Complete, standalone story</b><span>Submit a complete short story, not an excerpt, sample chapter or unfinished serial instalment.</span></li>
            <li><b>No AI assistance</b><span>Generative AI and AI-assisted writing tools must not be used at any stage. This includes generating ideas or text, writing, rewriting, editing, paraphrasing, translating, expanding or polishing any part of the entry. Entries found to break this rule will be disqualified. If you are unsure whether a tool is AI-assisted, contact info@palixia.com before submitting.</span></li>
            <li><b>Your work and permissions</b><span>You must own the story and have the right to submit it. Do not include material copied from another creator or material you do not have permission to use.</span></li>
            <li><b>English, 1,000 to 5,000 words</b><span>The story itself must be in English. Titles and author notes don't count toward the total.</span></li>
            <li><b>Open to writers everywhere</b><span>Anyone with a free Palixia account may enter, regardless of country.</span></li>
          </ul>
        </section>

        <section>
          <h2>Your story stays yours</h2>
          <p>You keep full rights to your story. Entering doesn't transfer ownership to Palixia.</p>
          <h3>How we judge</h3>
          <p>Eligible stories will be judged by the Palixia judging team on originality, storytelling, character and development, writing quality, and how effectively the story concludes. Reads, likes, comments and follower counts will not determine the winner.</p>
          <h3>Community participation</h3>
          <p>We encourage contestants to join the Palixia Community, introduce themselves, take part in writing discussions and connect with other writers. This is optional and has no influence on judging or the final result.</p>
          <p>You are also welcome to share your participation and invite friends to explore Palixia and discover stories by other writers. Sharing is optional and is not a condition of entry or winning.</p>
          <h3>Respectful participation</h3>
          <p>All contestants and community members are expected to treat one another respectfully. Harassment, insults, plagiarism, fake accounts or attempts to manipulate engagement or improperly influence the judges may result in disqualification.</p>
          <h3>The prize</h3>
          <p>There will be one winning story, and its writer will receive the $100 prize. The winner will be announced on 14 February 2027.</p>
          <h3>How the prize is paid</h3>
          <p>Palixia will contact the winning writer through their registered account or associated email after the announcement to arrange payment. Payment method and timing will be confirmed directly with the winner.</p>
        </section>

        <section>
          <h2>Questions</h2>
          <details><summary>Can I enter from outside my country?</summary><p>Yes. The competition is open to writers anywhere in the world.</p></details>
          <details><summary>Can I enter a story I've posted elsewhere?</summary><p>No. The story must never have been publicly published or shared anywhere before submissions open. This includes stories previously published on Palixia.</p></details>
          <details><summary>Can I enter a story I submitted privately to another competition?</summary><p>Yes, provided it was never publicly released, published or shared and it meets all the other rules.</p></details>
          <details><summary>Can I enter a story I've already published on Palixia?</summary><p>No. Stories published on Palixia before 7 January 2027 are not eligible. Your entry must be a new, previously unpublished story published on Palixia during the competition submission window.</p></details>
          <details><summary>Can I submit an excerpt or an unfinished series?</summary><p>No. Entries must be complete, standalone short stories.</p></details>
          <details><summary>Can I submit more than one story?</summary><p>No. Each writer may enter one story.</p></details>
          <details><summary>Can I use AI to write or edit my story?</summary><p>No. Generative AI and AI-assisted writing tools are prohibited at every stage, including generating ideas, drafting, rewriting, editing, translating and polishing.</p></details>
          <details><summary>Are reads and likes part of judging?</summary><p>No. The judging team will assess the story itself. Reads, likes, comments and follower counts do not determine the winner.</p></details>
          <details><summary>What language should I write in?</summary><p>English.</p></details>
          <details><summary>Do I have to join the Community or share my entry?</summary><p>No. Joining the Palixia Community, taking part in discussions and sharing your participation are encouraged but completely optional. They do not affect judging.</p></details>
          <details><summary>When will the winner be announced?</summary><p>The winner will be announced on 14 February 2027 on Palixia and on our X (@PALIXIANOVEL) and TikTok pages.</p></details>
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
