import './globals.css';
import './palixia-typography.css';
import './palixia-contest.css';
import Providers from '@/components/Providers';
import ServiceWorkerRegistration from '@/components/ServiceWorkerRegistration';
import VisitorTracker from '@/components/VisitorTracker';

export const metadata = {
  title: { default: 'Palixia', template: '%s | Palixia' },
  description: 'Discover original stories from independent authors around the world. Read for free and publish your own stories for free on Palixia.',
  applicationName: 'Palixia',
  appleWebApp: {
    capable: true,
    title: 'Palixia',
    statusBarStyle: 'default',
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
  themeColor: '#6d38c7',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Mono&family=Inter:wght@400;500;600;700;800&family=Noto+Serif:wght@400;600;700&family=Literata:opsz,wght@7..72,400;7..72,600&family=Fraunces:opsz,wght@9..144,500;9..144,700&family=DM+Sans:wght@400;500;700&display=swap"
        />
      </head>
      <body>
        <ServiceWorkerRegistration />
        <Providers><VisitorTracker />{children}</Providers>
      </body>
    </html>
  );
}
