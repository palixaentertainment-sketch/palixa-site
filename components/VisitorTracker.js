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
    if (!pathname || pathname.startsWith('/admin')) return;
    const sessionId = getVisitorSessionId();
    if (!sessionId) return;

    supabase.from('visitor_events').insert({
      session_id: sessionId,
      path: pathname.slice(0, 500),
      user_id: user?.id || null,
      event_type: 'page_view',
    }).then(({ error }) => {
      if (error) console.warn('Palixia visit analytics unavailable:', error.message);
    });
  }, [pathname, user?.id]);

  return null;
}
