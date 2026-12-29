import Link from 'next/link';

import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Palixia Roadmap',
  description: 'Explore what is available on Palixia, the initiatives bringing our community together, what we are improving, and what we hope to build next.',
  path: '/roadmap',
});

const sections = [
  {
    eyebrow: 'AVAILABLE ON PALIXIA',
    title: 'What you can use today',
    intro: 'The foundations are here already. We will keep refining them as more readers and writers make Palixia their home.',
    items: [
      ['A home for stories', 'Readers can discover and read original fiction, while writers can publish their work without a publishing fee.'],
      ['Your personal library', 'Save books, bookmark stories, track reading progress and history, and organise titles on Want to Read, Reading Now and Finished shelves.'],
      ['A more comfortable reading experience', 'Adjustable reading text and line spacing, chapter navigation, and tools that make it easier to continue where you stopped.'],
      ['Discover new stories', 'Explore books through genres, discovery filters, featured stories, trending titles and recently released chapters.'],
      ['Follow the writers you love', 'Follow authors, keep up with their work, and take part through book comments, replies and likes.'],
      ['A writing space for creators', 'Publish and manage stories with a chapter editor that supports formatting, previews, autosave and word counts.'],
      ['Community conversations', 'Share posts, react, comment, reply, take part in polls and connect with other readers and writers.'],
      ['Palixia Sparks', 'Readers can purchase Sparks and use them to support authors. One Naira equals one Spark; authors receive 90% of reader support, while 10% goes to Palixia.'],
    ],
  },
  {
    eyebrow: 'COMMUNITY & EDITORIAL PROGRAMMES',
    title: 'What brings Palixia to life',
    intro: 'Palixia is more than a place to upload books. We are building regular reasons to read, participate, discover writers and celebrate stories.',
    items: [
      ['Palixia Daily', 'A recurring reason to open the site, discover something to read and build a reading habit.'],
      ['Daily Reading Challenge', 'Small reading prompts and challenges designed to encourage consistency and participation.'],
      ['Palixia Fridays', 'A regular community activity built around clues, story discovery and reader participation.'],
      ['Creator of the Week', 'A spotlight celebrating a writer and helping more readers discover their work.'],
      ['Palixia Originals', 'A growing collection of stories developed and presented as Palixia Originals.'],
      ['Book Polls & discussions', 'Questions, polls and conversations that let readers share opinions and connect over stories.'],
      ['Reading groups', 'A dedicated group experience is being developed so members can create a group identity, invite people and discuss books together.'],
      ['Seasonal specials', 'Themed reading and story activities, including the Christmas specials initiative, will give the community fresh experiences throughout the year.'],
      ['Palixia Wrapped', 'A personal reading recap that lets members look back on their reading activity and share their reading highlights.'],
      ['Short Story Competition 2027', 'Palixia’s January short story competition offers one $100 prize for one winning story. Writers enter by publishing an eligible, previously unpublished story on Palixia with the exact tag “Short Story Competition” during the submission window.'],
    ],
  },
  {
    eyebrow: 'CURRENT FOCUS',
    title: 'What we are working to improve',
    intro: 'These priorities are shaped by feedback from the people using Palixia and by what we need to make the platform more useful for readers as well as writers.',
    items: [
      ['A smoother mobile experience', 'Keep improving page layouts, reading comfort, navigation and publishing workflows on smaller screens.'],
      ['Reader growth and retention', 'Make it easier for new readers to find a story they enjoy and give existing readers meaningful reasons to return.'],
      ['Better book and author discovery', 'Strengthen recommendations, featured placements, author spotlights and the journey from discovering a book to reading it.'],
      ['A stronger community experience', 'Continue developing reading groups, community activities, discussions and ways for members to participate.'],
      ['Reading and writing tools', 'Keep refining chapter navigation, editor formatting, word counts, bookmarks, reading progress and library features.'],
      ['More consistent communication', 'Make platform updates, feature announcements, community activities and important information easier to find.'],
      ['Reader notifications', 'Explore useful notification improvements so readers can keep up with followed authors, new chapters and community activity without unnecessary noise.'],
    ],
  },
  {
    eyebrow: 'LOOKING FURTHER AHEAD',
    title: 'What we are exploring',
    intro: 'These are longer-term ideas, not confirmed release promises. Their timing and final scope will depend on resources, testing and community feedback.',
    items: [
      ['A dedicated mobile app', 'Explore what it would take to bring a dedicated Palixia experience to Android and iOS.'],
      ['More ways to support creators', 'Continue improving the Sparks experience and the tools around reader support and author earnings.'],
      ['Richer reading experiences', 'Explore additional personalisation, reading milestones and ways for readers to keep track of their journeys.'],
      ['Expanded discovery and recommendations', 'Help readers find stories that match their interests while giving more books a chance to be discovered.'],
      ['More creator opportunities', 'Explore additional spotlights, themed events, writing challenges and ways to introduce independent writers to new readers.'],
    ],
  },
];

function RoadmapSection({ section, index }) {
  return (
    <section className="roadmap-section" key={section.title}>
      <div className="roadmap-section-head">
        <span className="roadmap-number">0{index + 1}</span>
        <div>
          <p className="mono">{section.eyebrow}</p>
          <h2 className="h2">{section.title}</h2>
          <p className="muted">{section.intro}</p>
        </div>
      </div>
      <div className="roadmap-grid">
        {section.items.map(([title, description]) => (
          <article className="roadmap-card" key={title}>
            <span className="roadmap-card-mark" aria-hidden="true"></span>
            <div>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function DevelopmentRoadmapPage() {
  return (
    <div className="roadmap stack">
      <section className="roadmap-hero">
        <p className="mono">READ · PUBLISH · CONNECT</p>
        <h1 className="h1">The Palixia Roadmap</h1>
        <p className="roadmap-lead">A growing home for independent stories—and for the readers, writers and communities that bring them to life.</p>
        <p className="roadmap-note">Here is a fuller look at what is already available, the programmes and experiences taking shape, what we are improving now, and the ideas we are exploring for the future. We will keep this page updated as Palixia grows.</p>
        <div className="roadmap-status-key" aria-label="Roadmap sections">
          <span><i className="is-live" /> Available now</span>
          <span><i className="is-active" /> Community programmes</span>
          <span><i className="is-next" /> Current focus</span>
          <span><i className="is-explore" /> Exploring</span>
        </div>
      </section>

      <section className="roadmap-callout">
        <div>
          <p className="mono">OUR DIRECTION</p>
          <h2 className="h2">A platform built for readers and writers.</h2>
          <p>Our growth should not be measured only by how many stories are published. We want more people to discover books, enjoy reading, return regularly, support creators and feel part of a real reading community.</p>
        </div>
        <Link className="btn" href="/discover">Discover stories</Link>
      </section>

      {sections.map((section, index) => (
        <RoadmapSection section={section} index={index} key={section.title} />
      ))}

      <section className="roadmap-feedback">
        <p className="mono">HELP SHAPE WHAT COMES NEXT</p>
        <h2 className="h2">What would make Palixia better for you?</h2>
        <p>Tell us what you would like to read, what is missing from your reading experience, or what would make you return more often. Community feedback helps us decide what deserves attention.</p>
        <div className="row">
          <Link className="btn" href="/community">Join the conversation</Link>
          <Link className="btn ghost" href="/contact">Send feedback</Link>
        </div>
      </section>

      <p className="roadmap-footnote">This roadmap communicates our current direction, not guaranteed delivery dates. Some programmes are recurring initiatives, some improvements are ongoing, and future ideas may change as we learn from the community and work within available resources.</p>
    </div>
  );
}
