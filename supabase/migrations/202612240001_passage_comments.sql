-- Extend Palixia's existing passage_comments table.
-- The table already exists and stores stable passage_key values.
alter table public.passage_comments
  add column if not exists parent_id uuid references public.passage_comments(id) on delete cascade,
  add column if not exists prefix text not null default '',
  add column if not exists suffix text not null default '';

alter table public.passage_comments
  drop constraint if exists passage_comments_prefix_length_check,
  add constraint passage_comments_prefix_length_check check (char_length(prefix) <= 80),
  drop constraint if exists passage_comments_suffix_length_check,
  add constraint passage_comments_suffix_length_check check (char_length(suffix) <= 80);

create index if not exists passage_comments_chapter_created_idx
  on public.passage_comments(chapter_id, created_at);
create index if not exists passage_comments_parent_idx
  on public.passage_comments(parent_id);

-- Reply validation reads the parent row without recursively invoking this table's RLS.
create or replace function public.palixia_passage_parent_is_valid(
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
revoke all on function public.palixia_passage_parent_is_valid(uuid, uuid, text) from public, anon;
grant execute on function public.palixia_passage_parent_is_valid(uuid, uuid, text) to authenticated;

-- Restrict public reads to passages belonging to published chapters/books.
drop policy if exists "Passage comments are publicly readable" on public.passage_comments;
drop policy if exists "read passage comments on published chapters" on public.passage_comments;
create policy "Passage comments are publicly readable"
on public.passage_comments for select to anon, authenticated
using (
  exists (
    select 1
    from public.chapters c
    join public.books b on b.id = c.book_id
    where c.id = chapter_id and c.status = 'published' and b.status = 'published'
  )
);

drop policy if exists "Readers can add their own passage comments" on public.passage_comments;
drop policy if exists "post passage comments" on public.passage_comments;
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
    or public.palixia_passage_parent_is_valid(parent_id, chapter_id, passage_key)
  )
);

-- Keep the existing own-comment delete policy. Authors may also moderate comments
-- on chapters in their books.
drop policy if exists "Authors can moderate passage comments" on public.passage_comments;
create policy "Authors can moderate passage comments"
on public.passage_comments for delete to authenticated
using (
  exists (
    select 1
    from public.chapters c
    join public.books b on b.id = c.book_id
    where c.id = chapter_id and b.author_id = auth.uid()
  )
);

-- Notify the book's author for a new passage comment, and the original commenter for replies.
create or replace function public.notify_passage_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author_id uuid;
  v_parent_user uuid;
begin
  select b.author_id into v_author_id
  from public.chapters c
  join public.books b on b.id = c.book_id
  where c.id = new.chapter_id
    and c.status = 'published'
    and b.status = 'published';

  if v_author_id is not null and v_author_id <> new.user_id then
    insert into public.notifications (recipient_id, actor_id, kind, message, link_url)
    values (
      v_author_id, new.user_id, 'chapter_comment',
      'commented on a passage in your book',
      '/read/' || new.chapter_id::text
    );
  end if;

  if new.parent_id is not null then
    select user_id into v_parent_user
    from public.passage_comments
    where id = new.parent_id;

    if v_parent_user is not null
       and v_parent_user <> new.user_id
       and v_parent_user is distinct from v_author_id then
      insert into public.notifications (recipient_id, actor_id, kind, message, link_url)
      values (
        v_parent_user, new.user_id, 'chapter_comment_reply',
        'replied to your passage comment',
        '/read/' || new.chapter_id::text
      );
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists passage_comment_notification on public.passage_comments;
create trigger passage_comment_notification
after insert on public.passage_comments
for each row execute function public.notify_passage_comment();
