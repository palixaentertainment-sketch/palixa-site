'use client';

// Shared random browser-session ID for visitor analytics and signed-out reading counts.
export function getVisitorSessionId() {
  try {
    const key = 'palixia_analytics_session';
    let id = window.localStorage.getItem(key);
    if (!id) {
      id = typeof window.crypto?.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : 'px-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
      window.localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return null;
  }
}
