import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Community Guidelines',
  description: 'Standards for respectful reading, publishing and participation in the Palixia community.',
  path: '/community-guidelines',
});

export default function CommunityGuidelines() {
  return (
    <article className="stack narrow legal">
      <p className="mono">PALIXIA COMMUNITY</p>
      <h1 className="h1">Community Guidelines</h1>
      <p className="fine">Last updated 3 November 2026</p>
      <p>Palixia is a place for readers and writers to discover independent stories, publish books and connect with people who share an interest in reading. These guidelines apply to books, chapters, profiles, comments, replies, community posts, polls and other community features.</p>

      <h2 className="h2">Treat people with respect</h2>
      <p>Do not threaten, bully, harass, stalk, intimidate or target people with hateful abuse. Disagreement and criticism are welcome when expressed respectfully. Repeated unwanted contact, personal attacks and attempts to drive people away from the community are not.</p>

      <h2 className="h2">Respect creators and their rights</h2>
      <p>Publish only stories, text, artwork, covers and other material that you created or are permitted to share. Do not plagiarise, impersonate another creator or repost someone else's work as your own. See our <a href="/copyright">Copyright Policy</a> to report a concern.</p>

      <h2 className="h2">Keep people safe</h2>
      <p>Do not post unlawful content, scams, phishing links, malicious files, threats or content that sexually exploits or endangers minors. Do not publish another person's private or identifying information without permission. Do not use Palixia to facilitate violence, fraud or other serious wrongdoing.</p>

      <h2 className="h2">Publish responsibly</h2>
      <p>Use accurate titles, descriptions, author information and covers. Do not mislead readers about the content or authorship of a story. If a feature provides a content label or maturity setting, use it honestly. Do not upload material that you do not have the right to use.</p>

      <h2 className="h2">Use community features honestly</h2>
      <p>Keep posts, comments, replies and discussions relevant and constructive. Do not impersonate others, create fake engagement, manipulate reads, likes, follows, polls or other activity, or use community features for spam and repeated unsolicited promotion. Respect other users' boundaries and the purpose of each feature.</p>

      <h2 className="h2">Reporting and enforcement</h2>
      <p>If you see content or behaviour that may break these guidelines, email <a href="mailto:info@palixia.com?subject=Community%20Report">info@palixia.com</a>. Include the relevant username, book, chapter, post or link and explain the concern. We may review reports and take action proportionate to the issue, including removing content, restricting features or suspending accounts. Where reasonably practical, users affected by an enforcement decision may contact us to request a review.</p>

      <p>These guidelines work alongside our <a href="/terms">Terms of Service</a>, <a href="/copyright">Copyright Policy</a> and applicable law. We may update them as Palixia and its features develop.</p>
    </article>
  );
}
