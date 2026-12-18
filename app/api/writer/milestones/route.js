import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

function fail(message, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return fail('Writer milestones are not configured.', 503);

  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return fail('Please sign in again.', 401);

  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: 'Bearer ' + token } },
  });
  const { data: auth, error: authError } = await userClient.auth.getUser(token);
  if (authError || !auth?.user?.id) return fail('Your session has expired. Please sign in again.', 401);

  const { data: profile, error: profileError } = await userClient
    .from('profiles')
    .select('role,status,milestone_unlocked,milestone_seen')
    .eq('id', auth.user.id)
    .maybeSingle();
  if (profileError) return fail('Could not load your milestone progress.', 500);
  if (!profile || !['author', 'admin'].includes(profile.role) || profile.status !== 'active') {
    return fail('Active author access is required.', 403);
  }

  const { data: words, error: wordsError } = await userClient.rpc('author_published_word_count');
  if (wordsError) return fail('Could not load your published word total.', 500);

  return NextResponse.json({
    words: Number(words || 0),
    unlocked: Number(profile.milestone_unlocked || 0),
    seen: Number(profile.milestone_seen || 0),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
