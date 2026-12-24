-- Keep the RLS helper outside the exposed public API schema.
create schema if not exists palixia_internal;
revoke all on schema palixia_internal from public, anon;
grant usage on schema palixia_internal to authenticated;

create or replace function palixia_internal.passage_parent_is_valid(
  p_parent_id uuid, p_chapter_id uuid, p_passage_key text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.passage_comments parent
    where parent.id = p_parent_id
      and parent.chapter_id = p_chapter_id
      and parent.passage_key = p_passage_key
      and parent.parent_id is null
  );
$$;
revoke all on function palixia_internal.passage_parent_is_valid(uuid, uuid, text) from public, anon;
grant execute on function palixia_internal.passage_parent_is_valid(uuid, uuid, text) to authenticated;

drop policy if exists "Readers can add their own passage comments" on public.passage_comments;
create policy "Readers can add their own passage comments"
on public.passage_comments for insert to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.status = 'active'
  )
  and exists (
    select 1
    from public.chapters c
    join public.books b on b.id = c.book_id
    where c.id = chapter_id and c.status = 'published' and b.status = 'published'
  )
  and (
    parent_id is null
    or palixia_internal.passage_parent_is_valid(parent_id, chapter_id, passage_key)
  )
);

drop function if exists public.palixia_passage_parent_is_valid(uuid, uuid, text);

-- Trigger functions are invoked by Postgres triggers, not through the Data API.
revoke all on function public.notify_passage_comment() from public, anon, authenticated;
