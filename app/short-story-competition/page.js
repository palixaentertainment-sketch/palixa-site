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
    document.getElementById('enter')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <main className="cp">
      <div className="cp-wrap">
        <section className="cp-hero">
          <h1>Palixia January Short Story Competition</h1>
          <p>Have a story worth sharing?</p>
          <div className="cp-prize">$100</div>
          <p>Opens 7 January · Closes 7 February</p>
          <div className="cp-facts">
            <div><b aria-live="polite">{contest.days === null ? '—' : contest.days}</b>{countdownLabel}</div>
            <div><b>1k–5k</b>words</div>
            <div><b>English</b>language</div>
          </div>
          {isClosed
            ? <Link href="/signup" className="cp-hero-signup">Create your free account</Link>
            : <button type="button" onClick={scrollToEntry}>{isOpen ? 'How to enter' : 'Remind me'}</button>}
        </section>

        <nav className="cp-nav" aria-label="Competition sections">
          <a href="#enter">Enter</a><a href="#rules">Rules</a><a href="#prize">Prize</a><a href="#faq">FAQ</a>
        </nav>

        <h2>Key dates</h2>
        <div className="cp-dates">
          <div><b>7 Jan</b>Submissions open</div>
          <div><b>7 Feb</b>Submissions close</div>
          <div><b>14 Feb</b>Winner announced</div>
        </div>

        <section id="enter">
          <h2>How to enter</h2>
          <p>You enter by publishing your story on Palixia. There is no form and no fee.</p>
          <div className="cp-step"><span className="cp-number">1</span><div><h3>Make a free Palixia account</h3><p>Make a free Palixia account, or sign in to the one you have.</p><Link href="/signup" className="cp-inline-link">Create your free account</Link></div></div>
          <div className="cp-step"><span className="cp-number">2</span><div><h3>Write one original story</h3><p>Write one complete, standalone original story of 1,000 to 5,000 words, in English. It must be written by you and must never have been published or publicly shared anywhere before submissions open.</p></div></div>
          <div className="cp-step"><span className="cp-number">3</span><div><h3>Publish it with the tag</h3><p>Publish it on Palixia between 7 January and 7 February, and add this exact tag:</p><div className="cp-tag"><code>Short Story Competition</code><button type="button" onClick={copyTag}>{copied ? 'Copied' : 'Copy tag'}</button></div><small className="cp-note">Use the tag exactly as shown.</small></div></div>
        </section>

        <section id="rules">
          <h2>The key rules</h2>
          <div className="cp-key">
            <div>One entry per writer</div><div>Original and unpublished</div>
            <div>No AI assistance</div><div>Open to writers everywhere</div>
          </div>
          <details><summary>Read all rules</summary>
            <p>Entries that break a rule may not be considered.</p>
            <ul className="cp-rule-list">
              <li><b>One entry per writer</b><span>Each writer may enter one story. If you tag more than one, only your first eligible entry will be considered.</span></li>
              <li><b>Original and previously unpublished</b><span>Your entry must be an original work written by you. It must never have been published, posted, uploaded or publicly shared anywhere before submissions open. This includes Palixia, personal blogs, social media, writing platforms, websites and print. Stories published on Palixia before 7 January 2027 are not eligible. A private submission to another competition or publisher does not count as publication if the story was never publicly released.</span></li>
              <li><b>Complete, standalone story</b><span>Submit a complete short story, not an excerpt, sample chapter or unfinished serial instalment.</span></li>
              <li><b>No AI assistance</b><span>Generative AI and AI-assisted writing tools must not be used at any stage. This includes generating ideas or text, writing, rewriting, editing, paraphrasing, translating, expanding or polishing any part of the entry. Entries found to break this rule will be disqualified. If you are unsure whether a tool is AI-assisted, contact info@palixia.com before submitting.</span></li>
              <li><b>Your work and permissions</b><span>You must own the story and have the right to submit it. Do not include material copied from another creator or material you do not have permission to use.</span></li>
              <li><b>English, 1,000 to 5,000 words</b><span>The story itself must be in English. Titles and author notes don't count toward the total.</span></li>
              <li><b>Open to writers everywhere</b><span>Anyone with a free Palixia account may enter, regardless of country.</span></li>
            </ul>
          </details>
        </section>

        <section id="prize">
          <h2>Prize and judging</h2>
          <details><summary>Your story stays yours</summary><p>You keep full rights to your story. Entering doesn't transfer ownership to Palixia.</p></details>
          <details><summary>How we judge</summary>
            <p>Eligible stories will be assessed using the same five qualities:</p>
            <ul className="cp-rule-list">
              <li><b>Originality</b><span>A fresh idea, perspective or approach, and how creatively it is carried through.</span></li>
              <li><b>Storytelling</b><span>How well the story is structured, paced and developed, and how clearly its events fit together.</span></li>
              <li><b>Character and development</b><span>Believable characters, meaningful choices and relationships, and how they develop within the story.</span></li>
              <li><b>Writing quality</b><span>Clear, engaging prose, effective dialogue and thoughtful use of language.</span></li>
              <li><b>Conclusion</b><span>How effectively the ending brings the story together and leaves an impression.</span></li>
            </ul>
            <p>Every eligible entry will be considered against these same qualities. The winner will be selected based on the overall strength of the story. Reads, likes, comments and follower counts will not determine the winner.</p>
          </details>
          <details><summary>Community participation</summary><p>We encourage contestants to join the Palixia Writers &amp; Readers Community, introduce themselves, take part in writing discussions and connect with other writers and readers. This is optional and has no influence on judging or the final result.</p><p>You are also welcome to share your participation and invite friends and existing readers to explore Palixia, read your entry and discover stories by other writers. Help us build a reading community that continues beyond the competition.</p><p><a className="cp-inline-link" href="https://chat.whatsapp.com/F4wFtJh2jrPIuBstzi4Zcs" target="_blank" rel="noopener noreferrer">Join the Palixia Writers &amp; Readers Community on WhatsApp</a></p><p>Joining, inviting readers and sharing are optional and are not conditions of entry or winning.</p></details>
          <details><summary>Respectful participation</summary><p>All contestants and community members are expected to treat one another respectfully. Harassment, insults, plagiarism, fake accounts or attempts to manipulate engagement or improperly influence the judges may result in disqualification.</p></details>
          <details><summary>The prize</summary><p>There will be one winning story, and its writer will receive the $100 prize. The winner will be announced on 14 February 2027.</p></details>
          <details><summary>How the prize is paid</summary><p>Palixia will contact the winning writer through their registered account or associated email after the announcement to arrange payment. Payment method and timing will be confirmed directly with the winner.</p></details>
        </section>

        <section id="faq">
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

        <div className="cp-end">
          <h3>We can't wait to read what you write.</h3>
          <p>Pick your idea now. On 7 January, publish it and add the tag.</p>
          <Link href="/signup" className="cp-signup">Create your free account</Link>
        </div>
      </div>
    </main>
  );
}
