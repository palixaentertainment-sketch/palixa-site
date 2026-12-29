const SITE_URL = 'https://palixia.com';
const DEFAULT_IMAGE = '/brand/icon-512.png';

export function createPageMetadata({ title, description, path }) {
  const url = new URL(path, SITE_URL).toString();
  const image = new URL(DEFAULT_IMAGE, SITE_URL).toString();

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: 'Palixia',
      url,
      title,
      description,
      images: [{ url: image, width: 512, height: 512, alt: 'Palixia' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
}
