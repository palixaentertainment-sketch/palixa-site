import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Discover Authors',
  description: 'Explore independent writers and discover your next favourite author on Palixia.',
  path: '/authors',
});

export default function AuthorsLayout({ children }) {
  return children;
}
