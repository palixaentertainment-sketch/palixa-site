import WpBookCard from '@/components/WpBookCard';

// One book card for the whole site, so every page matches the homepage.
export default function BookCard({ b, badge }) {
  return <WpBookCard b={b} badge={badge} />;
}
