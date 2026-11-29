-- Palixia guest reading tracking.
-- Run once in Supabase SQL Editor after deploying the matching website code.
-- Guest identifiers reuse the random browser ID stored in local storage already used by visitor analytics.
-- No IP addresses, names, emails, or other direct identifiers are collected.

create table if not exists public.guest_chapter_reads (
  session_id text not null check (char_length(session_id) between 8 and 100),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (session_id, chapter_id)
);

create index if not exists guest_chapter_reads_book_created_idx
  on public.guest_chapter_reads (book_id, created_at desc);

create table if not exists public.guest_book_reads (
  session_id text not null check (char_length(session_id) between 8 and 100),
  book_id uuid not null references public.books(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (session_id, book_id)
);

create index if not exists guest_book_reads_created_idx
  on public.guest_book_reads (created_at desc);

alter table public.guest_chapter_reads enable row level security;
alter table public.guest_book_reads enable row level security;

-- Guest read tables are private. All writes happen inside the guarded RPC below.
revoke all on public.guest_chapter_reads from public, anon, authenticated;
revoke all on public.guest_book_reads from public, anon, authenticated;

create or replace function public.record_guest_read(
  p_chapter uuid,
  p_session_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_book uuid;
  v_chapter_rows integer;
  v_book_rows integer;
begin
  -- This endpoint is exclusively for signed-out visitors.
  if auth.uid() is not null then
    return;
  end if;

  -- Accept only the random session identifier format used by Palixia analytics.
  if p_session_id is null
     or char_length(p_session_id) < 8
     or char_length(p_session_id) > 100
     or p_session_id !~ '^[A-Za-z0-9_-]+$' then
    return;
  end if;

  select c.book_id
    into v_book
    from public.chapters c
    join public.books b on b.id = c.book_id
    where c.id = p_chapter
      and c.status = 'published'
      and b.status = 'published';

  if v_book is null then
    return;
  end if;

  -- Count a guest's first open of each chapter once per browser session.
  insert into public.guest_chapter_reads (session_id, chapter_id, book_id)
  values (p_session_id, p_chapter, v_book)
  on conflict (session_id, chapter_id) do nothing;

  get diagnostics v_chapter_rows = row_count;

  if v_chapter_rows > 0 then
    update public.chapters
      set reads = reads + 1
      where id = p_chapter;
  end if;

  -- Count the guest once per book per browser session, regardless of chapters opened.
  insert into public.guest_book_reads (session_id, book_id)
  values (p_session_id, v_book)
  on conflict (session_id, book_id) do nothing;

  get diagnostics v_book_rows = row_count;

  if v_book_rows > 0 then
    update public.books
      set reads = reads + 1
      where id = v_book;
  end if;
end;
$$;

revoke all on function public.record_guest_read(uuid, text) from public;
grant execute on function public.record_guest_read(uuid, text) to anon, authenticated;

-- Extend the existing admin summary without changing its existing response keys.
create or replace function public.admin_analytics_summary()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result json;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  select json_build_object(
    'page_views', (select count(*) from public.visitor_events),
    'unique_visitors', (select count(distinct session_id) from public.visitor_events),
    'views_today', (select count(*) from public.visitor_events where created_at >= date_trunc('day', now())),
    'views_7_days', (select count(*) from public.visitor_events where created_at >= now() - interval '7 days'),
    'readers', (select count(distinct user_id) from public.chapter_reads),
    'guest_reader_sessions', (select count(distinct session_id) from public.guest_chapter_reads),
    'guest_chapter_reads', (select count(*) from public.guest_chapter_reads),
    'authors', (select count(*) from public.profiles where role = 'author' and status = 'active'),
    'total_reads', (select coalesce(sum(reads), 0) from public.books where status = 'published'),
    'top_pages', coalesce((
      select json_agg(x) from (
        select path, count(*) as views
        from public.visitor_events
        where created_at >= now() - interval '30 days'
        group by path
        order by count(*) desc
        limit 5
      ) x
    ), '[]'::json)
  ) into result;

  return result;
end;
$$;

revoke all on function public.admin_analytics_summary() from public, anon;
grant execute on function public.admin_analytics_summary() to authenticated;
