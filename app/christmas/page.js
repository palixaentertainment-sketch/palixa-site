import Link from 'next/link';
import ChristmasStories from '@/components/ChristmasStories';

export const metadata = {
  title: 'Christmas Stories | Palixia',
  description: 'Discover festive romance, fantasy, mystery, drama and more in the Palixia Christmas Stories collection.',
};

export default function ChristmasPage() {
  return (
    <main className="page" style={{ paddingTop: '1.5rem' }}>
      <Link href="/" className="fine">← Back to Palixia</Link>
      <section style={{
        position: 'relative',
        overflow: 'hidden',
        marginTop: '1rem',
        padding: 'clamp(2rem, 6vw, 4.5rem)',
        borderRadius: '1.5rem',
        background: 'radial-gradient(circle at 85% 15%, rgba(185,145,225,.28), transparent 35%), linear-gradient(135deg, #21152f, #38234b 58%, #1b2434)',
        color: '#fff',
      }}>
        <span style={{ display: 'inline-block', padding: '.4rem .75rem', border: '1px solid rgba(255,255,255,.3)', borderRadius: '999px', fontSize: '.72rem', letterSpacing: '.12em' }}>PALIXIA SEASONAL SPECIAL</span>
        <div aria-hidden="true" style={{ position: 'absolute', right: '7%', top: '8%', fontSize: 'clamp(4rem, 13vw, 9rem)', opacity: .2 }}>✦</div>
        <p style={{ margin: '1.2rem 0 .4rem', color: '#e3c9ff', letterSpacing: '.12em', fontSize: '.75rem', fontWeight: 700 }}>A SEASON FOR STORIES</p>
        <h1 style={{ maxWidth: '720px', fontSize: 'clamp(2.5rem, 7vw, 5rem)', lineHeight: 1.02, margin: 0 }}>Christmas Stories</h1>
        <p style={{ maxWidth: '620px', lineHeight: 1.7, color: 'rgba(255,255,255,.82)', fontSize: '1.05rem', margin: '1rem 0 0' }}>Settle in with stories made for the season. Find a little romance, a touch of wonder, unexpected twists and moments that stay with you.</p>
      </section>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.6rem', margin: '1.25rem 0 2rem' }}>
        {['Romance', 'Fantasy', 'Mystery', 'Drama', 'Comedy', 'Family'].map((genre) => (
          <span key={genre} style={{ border: '1px solid var(--line)', borderRadius: '999px', padding: '.45rem .8rem', color: 'var(--muted)', fontSize: '.85rem' }}>{genre}</span>
        ))}
      </div>

      <ChristmasStories showEmpty />
      <section style={{ marginTop: '2rem', padding: '1.4rem', borderRadius: '1rem', background: 'var(--soft)' }}>
        <h2 className="h2">Have a story for the season?</h2>
        <p className="fine">Publish your story on Palixia and add the exact tag <strong>Christmas Special</strong>. It will be eligible to appear in this collection.</p>
        <Link href="/dashboard" className="btn">Go to author dashboard</Link>
      </section>
    </main>
  );
}
