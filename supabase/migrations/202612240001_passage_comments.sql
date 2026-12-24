-- Passage-level comments. Additive: existing chapter comments are unchanged.
create table if not exists public.passage_comments (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.passage_comments(id) on delete cascade,
  quote text not null check (char_length(btrim(quote)) between 1 and 1000),
  prefix text not null default '' check (char_length(prefix) <= 80),
  suffix text not null default '' check (char_length(suffix) <= 80),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists passage_comments_chapter_idx on public.passage_comments(chapter_id, created_at);
create index if not exists passage_comments_parent_idx on public.passage_comments(parent_id);

alter table public.passage_comments enable row level security;

-- Validate reply targets without recursively invoking passage_comments RLS.
create or replace function public.palixia_passage_parent_is_valid(
  p_parent_id uuid, p_chapter_id uuid, p_quote text
)
returns boolean language sql stable security definer set search_path = public as $
  select exists (
    select 1 from public.passage_comments parent
    where parent.id = p_parent_id and parent.chapter_id = p_chapter_id
      and parent.parent_id is null and parent.quote = p_quote
  );
$;
revoke all on function public.palixia_passage_parent_is_valid(uuid, uuid, text) from public, anon;
grant execute on function public.palixia_passage_parent_is_valid(uuid, uuid, text) to authenticated;

drop policy if exists "read passage comments on published chapters" on public.passage_comments;
create policy "read passage comments on published chapters"
on public.passage_comments for select to anon, authenticated
using (
  exists (
    select 1 from public.chapters c join public.books b on b.id = c.book_id
    where c.id = chapter_id and c.status = 'published' and b.status = 'published'
  )
);
drop policy if exists "post passage comments" on public.passage_comments;
create policy "post passage comments"
on public.passage_comments for insert to authenticated
with check (
  auth.uid() = user_id
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active')
  and exists (
    select 1 from public.chapters c join public.books b on b.id = c.book_id
    where c.id = chapter_id and c.status = 'published' and b.status = 'published'
  )
  and (
    parent_id is null or public.palixia_passage_parent_is_valid(parent_id, chapter_id, quote)
  )
);
drop policy if exists "edit own passage comments" on public.passage_comments;
create policy "edit own passage comments"
on public.passage_comments for update to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "delete passage comments" on public.passage_comments;
create policy "delete passage comments"
on public.passage_comments for delete to authenticated
using (
  auth.uid() = user_id or exists (
    select 1 from public.chapters c join public.books b on b.id = c.book_id
    where c.id = chapter_id and b.author_id = auth.uid()
  )
);
grant select on public.passage_comments to anon, authenticated;
grant insert (chapter_id, user_id, parent_id, quote, prefix, suffix, body) on public.passage_comments to authenticated;
grant update (body, updated_at) on public.passage_comments to authenticated;
grant delete on public.passage_comments to authenticated;

-- Reuse the existing notification kinds; passage comments are still chapter comments.
create or replace function public.notify_passage_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_author_id uuid;
  v_parent_user uuid;
begin
  select b.author_id into v_author_id
  from public.chapters c join public.books b on b.id = c.book_id
  where c.id = new.chapter_id and c.status = 'published' and b.status = 'published';

  if v_author_id is not null and v_author_id <> new.user_id then
    insert into public.notifications (recipient_id, actor_id, kind, message, link_url)
    values (v_author_id, new.user_id, 'chapter_comment',
      'commented on a passage in your book', '/read/' || new.chapter_id::text);
  end if;

  if new.parent_id is not null then
    select user_id into v_parent_user from public.passage_comments where id = new.parent_id;
    if v_parent_user is not null and v_parent_user <> new.user_id
       and v_parent_user is distinct from v_author_id then
      insert into public.notifications (recipient_id, actor_id, kind, message, link_url)
      values (v_parent_user, new.user_id, 'chapter_comment_reply',
        'replied to your passage comment', '/read/' || new.chapter_id::text);
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists passage_comment_notification on public.passage_comments;
create trigger passage_comment_notification after insert on public.passage_comments
for each row execute function public.notify_passage_comment();
