import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

function fail(message, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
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

  let body;
  try { body = await request.json(); } catch { return fail('Invalid request body.'); }
  const tier = Number(body?.tier);
  if (!Number.isInteger(tier) || tier < 1 || tier > 5) return fail('Choose a valid milestone level.');

  const { data: profile, error: profileError } = await userClient
    .from('profiles')
    .select('role,status')
    .eq('id', auth.user.id)
    .maybeSingle();
  if (profileError) return fail('Could not verify your author access.', 500);
  if (!profile || !['author', 'admin'].includes(profile.role) || profile.status !== 'active') {
    return fail('Active author access is required.', 403);
  }

  const { data: claimed, error: claimError } = await userClient.rpc('claim_author_milestone_seen', { p_tier: tier });
  if (claimError) return fail('Could not save your milestone celebration.', 500);

  const { data: current, error: currentError } = await userClient
    .from('profiles')
    .select('milestone_seen')
    .eq('id', auth.user.id)
    .maybeSingle();
  if (currentError) return fail('Could not confirm your milestone progress.', 500);

  return NextResponse.json({
    claimed: claimed === true,
    seen: Number(current?.milestone_seen || 0),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
