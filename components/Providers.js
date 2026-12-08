'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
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
          <footer className={isInstalledApp ? 'foot foot-app' : 'foot'}>
            {isInstalledApp ? (
              <div className="foot-app-inner">
                <div className="foot-app-brand">
                  <Logo size="footer" />
                  <p>Discover independent stories. Read for free and publish your own for free.</p>
                  <a href="mailto:info@palixia.com">info@palixia.com</a>
                </div>
                <details className="foot-app-links">
                  <summary>About, help &amp; legal</summary>
                  <div>
                    <Link href="/about">About Palixia</Link>
                    <Link href="/help">Help Centre</Link>
                    <Link href="/contact">Contact Us</Link>
                    <Link href="/community-guidelines">Community Guidelines</Link>
                    <Link href="/terms">Terms of Service</Link>
                    <Link href="/privacy">Privacy Policy</Link>
                    <Link href="/copyright">Copyright Policy</Link>
                    <Link href="/refund-policy">Payment &amp; Refund Policy</Link>
                    <Link href="/cookies">Cookie Policy</Link>
                  </div>
                </details>
                <p className="foot-app-copyright">&copy; {new Date().getFullYear()} Palixia. All rights reserved.</p>
              </div>
            ) : (
              <>
                <NewsletterSignup />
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
                    <Link href="/">Home</Link><Link href="/discover">Discover</Link><Link href="/community">Community</Link><Link href="/library">My Library</Link><PublishLink className="">Publish on Palixia</PublishLink>
                  </div>
                  <div className="foot-column">
                    <h2 className="foot-heading">Resources</h2>
                    <Link href="/about">About Palixia</Link><Link href="/roadmap">Development Roadmap</Link><Link href="/authors">Explore Authors</Link><Link href="/help">Help Centre</Link><Link href="/contact">Contact Us</Link><Link href="/community-guidelines">Community Guidelines</Link>
                  </div>
                  <div className="foot-column">
                    <h2 className="foot-heading">Legal</h2>
                    <Link href="/terms">Terms of Service</Link><Link href="/privacy">Privacy Policy</Link><Link href="/copyright">Copyright Policy</Link><Link href="/refund-policy">Payment &amp; Refund Policy</Link><Link href="/cookies">Cookie Policy</Link>
                  </div>
                </div>
                <div className="foot-bottom"><p className="fine">&copy; {new Date().getFullYear()} Palixia. All rights reserved.</p></div>
              </>
            )}
          </footer>
          <MobileNav />
        </>
      )}
    </AuthProvider>
  );
}
