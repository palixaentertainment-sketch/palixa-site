'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';
import { AuthProvider } from '@/lib/auth';
import Header from '@/components/Header';
import SocialLinks from '@/components/SocialLinks';
import InstallAppPrompt from '@/components/InstallAppPrompt';
import CommunityAnnouncement from '@/components/CommunityAnnouncement';
import MobileNav from '@/components/MobileNav';

export default function Providers({ children }) {
  // Apply the same saved site-wide theme on every route, including auth pages
  // that intentionally render without the main navigation and theme toggle.
  useEffect(() => {
    let theme = 'light';
    try {
      const saved = window.localStorage.getItem('palixia-theme');
      if (saved === 'dark' || saved === 'light') theme = saved;
    } catch (e) {
      // Keep the site's light default when browser storage is unavailable.
    }
    document.documentElement.dataset.theme = theme;
  }, []);

  const pathname = usePathname() || '/';
  const reading = pathname.startsWith('/read/');
  const signingIn = pathname.startsWith('/login') || pathname.startsWith('/signup');
  const standaloneFoundingAuthors = pathname === '/founding-authors';
  return (
    <AuthProvider>
      {!signingIn && !reading && !standaloneFoundingAuthors && <><InstallAppPrompt /><CommunityAnnouncement /></>}
      {reading || standaloneFoundingAuthors ? children : signingIn ? (
        <div className="auth-experience">
          <main className="auth-page-shell">{children}</main>
        </div>
      ) : (
        <>
          <Header />
          <main className="wrap page">{children}</main>
          <footer className="foot">
            <div className="foot-social-row">
              <SocialLinks compact />
            </div>
            <nav className="foot-nav" aria-label="Footer">
              <div className="foot-nav-row">
                <Link href="/about">About Palixia</Link>
                <Link href="/authors">Writers</Link>\n                <Link href="/founding-authors">Founding Authors</Link>
                <Link href="/help">Help</Link>
                <Link href="/contact">Contact</Link>
                <Link href="/publisher-partnerships">Publisher Partnerships</Link>
              </div>
              <div className="foot-policy-row">
                <Link href="/terms">Terms of Service</Link>
                <Link href="/privacy">Privacy Policy</Link>
                <Link href="/community-guidelines">Community Guidelines</Link>
                <Link href="/copyright">Copyright Policy</Link>
              </div>
            </nav>
            <div className="foot-bottom">
              <p className="fine">&copy; {new Date().getFullYear()} Palixia. All rights reserved.</p>
            </div>
          </footer>
          <MobileNav />
        </>
      )}
    </AuthProvider>
  );
}
