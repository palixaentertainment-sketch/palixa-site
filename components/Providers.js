'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AuthProvider } from '@/lib/auth';
import Header from '@/components/Header';
import AuthHeader from '@/components/AuthHeader';
import Logo from '@/components/Logo';
import SocialLinks from '@/components/SocialLinks';
import InstallAppPrompt from '@/components/InstallAppPrompt';
import CommunityAnnouncement from '@/components/CommunityAnnouncement';
import MobileNav from '@/components/MobileNav';

export default function Providers({ children }) {
  const pathname = usePathname() || '/';
  const [isInstalledApp, setIsInstalledApp] = useState(false);
  useEffect(() => {
    const checkDisplayMode = () => setIsInstalledApp(
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      window.navigator.standalone === true
    );
    checkDisplayMode();
    const media = window.matchMedia('(display-mode: standalone)');
    media.addEventListener?.('change', checkDisplayMode);
    window.addEventListener('appinstalled', checkDisplayMode);
    return () => {
      media.removeEventListener?.('change', checkDisplayMode);
      window.removeEventListener('appinstalled', checkDisplayMode);
    };
  }, []);
  const reading = pathname.startsWith('/read/');
  const signingIn = pathname.startsWith('/login') || pathname.startsWith('/signup');
  return (
    <AuthProvider>
      {!signingIn && !reading && <><InstallAppPrompt /><CommunityAnnouncement /></>}
      {reading ? children : signingIn ? (
        <div className="auth-experience">
          <AuthHeader />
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
                <span aria-hidden="true">|</span>
                <Link href="/authors">Writers</Link>
                <span aria-hidden="true">|</span>
                <Link href="/help">Help</Link>
              </div>
              <div className="foot-nav-row">
                <Link href="/terms">Terms</Link>
                <span aria-hidden="true">|</span>
                <Link href="/privacy">Privacy</Link>
                <span aria-hidden="true">|</span>
                <Link href="/contact">Contact</Link>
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
