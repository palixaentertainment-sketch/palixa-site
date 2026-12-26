// App identity when Palixia is added to a phone's home screen.
export default function manifest() {
  return {
    id: '/',
    name: 'Palixia',
    short_name: 'Palixia',
    description: 'Discover, read and publish original stories on Palixia.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#6d38c7',
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
