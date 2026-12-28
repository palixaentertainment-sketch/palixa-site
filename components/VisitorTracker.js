'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { getVisitorSessionId } from '@/lib/visitorSession';

export default function VisitorTracker() {
  const pathname = usePathname();
  const { user } = useAuth();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return undefined;
    const sessionId = getVisitorSessionId();
    if (!sessionId) return undefined;

    // Analytics must never compete with the page's first content requests.
    // Record the visit when the browser is idle, with a short fallback for browsers
    // that do not implement requestIdleCallback.
    let cancelled = false;
    const recordVisit = () => {
      if (cancelled) return;
      supabase.from('visitor_events').insert({
        session_id: sessionId,
        path: pathname.slice(0, 500),
        user_id: user?.id || null,
        event_type: 'page_view',
      }).then(({ error }) => {
        if (error) console.warn('Palixia visit analytics unavailable:', error.message);
      });
    };

    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(recordVisit, { timeout: 2000 });
      return () => {
        cancelled = true;
        if (typeof window.cancelIdleCallback === 'function') {
          window.cancelIdleCallback(idleId);
        }
      };
    }

    const timeoutId = window.setTimeout(recordVisit, 800);
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [pathname, user?.id]);

  return null;
}
