import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Founding Authors',
  description: 'Meet the independent writers recognised for helping build the early Palixia community.',
  path: '/founding-authors',
});

export default function FoundingAuthorsLayout({ children }) {
  return children;
}
