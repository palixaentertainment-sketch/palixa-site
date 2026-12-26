'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';

export default function MobileNav() {
  const pathname = usePathname() || '/';
  const { user } = useAuth();
  if (pathname.startsWith('/read/')) return null;
  const items = [
    { href: '/', label: 'Home', match: (p) => p === '/', icon: <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /> },
    { href: '/discover', label: 'Discover', match: (p) => p.startsWith('/discover') || p.startsWith('/book') || p.startsWith('/categories') || p.startsWith('/authors') || p.startsWith('/author/'), icon: <path d="M19 11a8 8 0 1 1-16 0a8 8 0 1 1 16 0M21 21l-4.3-4.3" /> },
    { href: '/community', label: 'Community', match: (p) => p.startsWith('/community'), icon: <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /> },
    { href: '/library', label: 'Library', match: (p) => p.startsWith('/library'), icon: <path d="M16 6l4 14M12 6v14M8 8v12M4 4v16" /> },
    { href: user ? '/profile' : '/login', label: 'Profile', match: (p) => p.startsWith('/profile') || p.startsWith('/dashboard') || p.startsWith('/login') || p.startsWith('/signup'), icon: <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0a4 4 0 0 1 8 0" /> },
  ];

  return (
    <nav className="bottomnav pnav" aria-label="Main">
      {items.map((it) => {
        const active = it.match(pathname);
        return (
          <Link key={it.label} href={it.href} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{it.icon}</svg>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
