import './globals.css';
import Providers from '@/components/Providers';
import ServiceWorkerRegistration from '@/components/ServiceWorkerRegistration';
import VisitorTracker from '@/components/VisitorTracker';

export const metadata = {
  metadataBase: new URL('https://www.palixia.com'),
  title: { default: 'Palixia — Read & Publish Original Stories', template: '%s | Palixia' },
  description: 'Discover original stories from independent authors around the world. Read for free and publish your own stories for free on Palixia.',
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    url: 'https://www.palixia.com',
    siteName: 'Palixia',
    title: 'Palixia — Read & Publish Original Stories',
    description: 'Discover original stories from independent authors around the world. Read for free and publish your own stories for free on Palixia.',
  },
  twitter: {
    card: 'summary',
    title: 'Palixia — Read & Publish Original Stories',
    description: 'Discover original stories from independent authors around the world. Read for free and publish your own stories for free on Palixia.',
  },
  icons: {
    icon: '/brand/icon-512.png',
    shortcut: '/brand/icon-512.png',
    apple: '/brand/icon-512.png',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Mono&family=Instrument+Sans:wght@400;500;600;700;800;900&family=Literata:opsz,wght@7..72,400;7..72,600&display=swap"
        />
      </head>
      <body>
        <ServiceWorkerRegistration />
        <Providers><VisitorTracker />{children}</Providers>
      </body>
    </html>
  );
}
