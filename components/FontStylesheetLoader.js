'use client';

import { useEffect } from 'react';

// Load the hosted font stylesheet without making it a render-blocking resource.
// The system font stack remains available until the web fonts finish downloading.
export default function FontStylesheetLoader() {
  useEffect(() => {
    const stylesheet = document.querySelector('link[data-palixia-fonts]');
    if (!stylesheet) return;

    if (stylesheet.sheet) {
      stylesheet.media = 'all';
      return;
    }

    const activateStylesheet = () => {
      stylesheet.media = 'all';
    };

    stylesheet.addEventListener('load', activateStylesheet, { once: true });
    return () => stylesheet.removeEventListener('load', activateStylesheet);
  }, []);

  return null;
}
