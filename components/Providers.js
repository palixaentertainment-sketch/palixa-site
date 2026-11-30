'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import PublishLink from '@/components/PublishLink';
import { AuthProvider } from '@/lib/auth';
import Header from '@/components/Header';
import AuthHeader from '@/components/AuthHeader';
import Logo from '@/components/Logo';
import SocialLinks from '@/components/SocialLinks';
import InstallAppPrompt from '@/components/InstallAppPrompt';
import CommunityAnnouncement from '@/components/CommunityAnnouncement';
import MobileNav from '@/components/MobileNav';
import NewsletterSignup from '@/components/NewsletterSignup';

export default function Providers({ children }) {
  const pathname = usePathname() || '/';
  const [appMode, setAppMode] = useState(false);

  useEffect(() => {
    const enabled = window.localStorage.getItem('palixia_app_mode') === '1'
      || new URLSearchParams(window.location.search).get('app') === '1'
      || document.documentElement.dataset.palixiaApp === 'true';
    if (enabled) {
      window.localStorage.setItem('palixia_app_mode', '1');
      document.documentElement.dataset.palixiaApp = 'true';
      setAppMode(true);
    }
  }, []);
  const reading = pathname.startsWith('/read/');
  const signingIn = pathname.startsWith('/login') || pathname.startsWith('/signup');
  return (
    <AuthProvider>
      {!appMode && <InstallAppPrompt />}
      {!appMode && <CommunityAnnouncement />}
      {reading ? (
        children
      ) : (
        <>
          {signingIn ? <AuthHeader /> : <Header />}
          <main className="wrap page">{children}</main>
          {!appMode && <footer className="foot">
            {!signingIn && <NewsletterSignup />}
            <div className="foot-inner">
              <div className="foot-brand">
                <Logo size="footer" />
                <p>Discover independent stories. Read for free and publish your own for free.</p>
                <div className="foot-social">
                  <span className="foot-heading">Connect with us</span>
                  <SocialLinks compact />
                  <a href="mailto:info@palixia.com">info@palixia.com</a>
                </div>
              </div>
              <div className="foot-column">
                <h2 className="foot-heading">Quick Links</h2>
                <Link href="/">Home</Link>
                <Link href="/discover">Discover</Link>
                <Link href="/community">Community</Link>
                <Link href="/library">My Library</Link>
                <PublishLink className="">Publish on Palixia</PublishLink>
              </div>
              <div className="foot-column">
                <h2 className="foot-heading">Resources</h2>
                <Link href="/about">About Palixia</Link>
                <Link href="/roadmap">Development Roadmap</Link>
                <Link href="/authors">Explore Authors</Link>
                <Link href="/help">Help Centre</Link>
                <Link href="/contact">Contact Us</Link>
                <Link href="/community-guidelines">Community Guidelines</Link>
              </div>
              <div className="foot-column">
                <h2 className="foot-heading">Legal</h2>
                <Link href="/terms">Terms of Service</Link>
                <Link href="/privacy">Privacy Policy</Link>
                <Link href="/copyright">Copyright Policy</Link>
                <Link href="/refund-policy">Payment &amp; Refund Policy</Link>
                <Link href="/cookies">Cookie Policy</Link>
              </div>
            </div>
            <div className="foot-bottom">
              <p className="fine">&copy; {new Date().getFullYear()} Palixia. All rights reserved.</p>
            </div>
          </footer>}
          <MobileNav />
        </>
      )}
    </AuthProvider>
  );
}
