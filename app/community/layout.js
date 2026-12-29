import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Palixia Community',
  description: 'Join readers and writers discussing books, sharing work and connecting with the Palixia community.',
  path: '/community',
});

export default function CommunityLayout({ children }) {
  return children;
}
