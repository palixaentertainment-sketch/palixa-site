import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'About Palixia',
  description: 'Meet Palixia, a free reading and publishing platform for independent stories and the people who love them.',
  path: '/about',
});

export default function AboutLayout({ children }) {
  return children;
}
