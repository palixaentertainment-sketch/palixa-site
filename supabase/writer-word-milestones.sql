-- Writer Word Journey milestones.
-- Additive migration: preserves the existing published-word calculation and notification table.
-- Existing writers are backfilled BEFORE milestone triggers are installed, so no historical
-- notifications or celebrations are generated.

alter table public.profiles
  add column if not exists milestone_unlocked integer not null default 0
    check (milestone_unlocked between 0 and 5);

alter table public.profiles
  add column if not exists milestone_seen integer not null default 0
    check (milestone_seen between 0 and 5);

-- This helper intentionally mirrors author_published_word_count() exactly:
-- published text books + published chapters only, with the same HTML/entity cleanup and token regex.
create or replace function public.writer_published_word_total(p_author_id uuid)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum((
    select count(*)::bigint
    from regexp_matches(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            coalesce(c.content, ''),
            '<[^>]*>', ' ', 'g'
          ),
          '&nbsp;|&#160;', ' ', 'gi'
        ),
        '&amp;', '&', 'gi'
      ),
      $re$[[:alnum:]]+([’'][[:alnum:]]+)*$re$,
      'g'
    )
  )), 0)::bigint
  from public.books b
  join public.chapters c on c.book_id = b.id
  where b.author_id = p_author_id
    and b.status = 'published'
    and b.book_type = 'text'
    and c.status = 'published'
    and p_author_id is not null;
$$;

revoke all on function public.writer_published_word_total(uuid) from public, anon, authenticated;

-- One-time baseline: existing authors start with their current level already unlocked AND seen.
-- The zero-level guard makes an accidental rerun unable to lower previously earned milestones.
update public.profiles p
set
  milestone_unlocked = case
    when totals.words >= 250000 then 5
    when totals.words >= 100000 then 4
    when totals.words >= 50000 then 3
    when totals.words >= 20000 then 2
    when totals.words >= 5000 then 1
    else 0
  end,
  milestone_seen = case
    when totals.words >= 250000 then 5
    when totals.words >= 100000 then 4
    when totals.words >= 50000 then 3
    when totals.words >= 20000 then 2
    when totals.words >= 5000 then 1
    else 0
  end
from (
  select p2.id, public.writer_published_word_total(p2.id) as words
  from public.profiles p2
  where p2.role in ('author', 'admin')
) totals
where p.id = totals.id
  and p.role in ('author', 'admin')
  and p.milestone_unlocked = 0
  and p.milestone_seen = 0;

-- Called only from the chapter/book triggers. Locking the profile row serializes concurrent
-- chapter writes so a milestone notification is inserted exactly once per level.
create or replace function public.check_writer_word_milestone(p_author_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_words bigint;
  v_tier integer;
  v_unlocked integer;
  v_level integer;
  v_threshold bigint;
begin
  if p_author_id is null then
    return;
  end if;

  select milestone_unlocked
    into v_unlocked
  from public.profiles
  where id = p_author_id
  for update;

  if not found then
    return;
  end if;

  v_words := public.writer_published_word_total(p_author_id);
  v_tier := case
    when v_words >= 250000 then 5
    when v_words >= 100000 then 4
    when v_words >= 50000 then 3
    when v_words >= 20000 then 2
    when v_words >= 5000 then 1
    else 0
  end;

  if v_tier > v_unlocked then
    v_level := v_unlocked + 1;
    while v_level <= v_tier loop
      v_threshold := case v_level
        when 1 then 5000
        when 2 then 20000
        when 3 then 50000
        when 4 then 100000
        else 250000
      end;

      insert into public.notifications (recipient_id, actor_id, kind, message, link_url)
      values (
        p_author_id,
        p_author_id,
        'milestone',
        'has reached ' || to_char(v_threshold, 'FM999,999,999') || ' published words.',
        '/dashboard'
      );
      v_level := v_level + 1;
    end loop;

    update public.profiles
    set milestone_unlocked = v_tier
    where id = p_author_id;
  end if;
end;
$$;

revoke all on function public.check_writer_word_milestone(uuid) from public, anon, authenticated;

create or replace function public.refresh_writer_milestone_after_chapter_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old_author uuid;
  v_new_author uuid;
begin
  if tg_op <> 'INSERT' then
    select author_id into v_old_author
    from public.books
    where id = old.book_id;
  end if;

  if tg_op <> 'DELETE' then
    select author_id into v_new_author
    from public.books
    where id = new.book_id;
  end if;

  if v_old_author is not null then
    perform public.check_writer_word_milestone(v_old_author);
  end if;

  if v_new_author is not null and v_new_author is distinct from v_old_author then
    perform public.check_writer_word_milestone(v_new_author);
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.refresh_writer_milestone_after_chapter_change() from public, anon, authenticated;

drop trigger if exists writer_word_milestone_chapter_change on public.chapters;
create trigger writer_word_milestone_chapter_change
after insert or update of status, content, book_id or delete
on public.chapters
for each row
execute function public.refresh_writer_milestone_after_chapter_change();

-- Book status/type/ownership changes also affect the exact total shown on Word Journey.
create or replace function public.refresh_writer_milestone_after_book_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old_author uuid;
  v_new_author uuid;
begin
  if tg_op <> 'INSERT' then
    v_old_author := old.author_id;
  end if;

  if tg_op <> 'DELETE' then
    v_new_author := new.author_id;
  end if;

  if v_old_author is not null then
    perform public.check_writer_word_milestone(v_old_author);
  end if;

  if v_new_author is not null and v_new_author is distinct from v_old_author then
    perform public.check_writer_word_milestone(v_new_author);
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.refresh_writer_milestone_after_book_change() from public, anon, authenticated;

drop trigger if exists writer_word_milestone_book_change on public.books;
create trigger writer_word_milestone_book_change
after insert or update of status, book_type, author_id or delete
on public.books
for each row
execute function public.refresh_writer_milestone_after_book_change();

-- Atomically claim the next celebration. Only the signed-in writer can advance their own
-- seen level, only one level at a time, and never beyond the unlocked level.
create or replace function public.claim_author_milestone_seen(p_tier integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or p_tier < 1 or p_tier > 5 then
    return false;
  end if;

  update public.profiles
  set milestone_seen = p_tier
  where id = auth.uid()
    and role in ('author', 'admin')
    and p_tier = milestone_seen + 1
    and p_tier <= milestone_unlocked;

  return found;
end;
$$;

revoke all on function public.claim_author_milestone_seen(integer) from public, anon;
grant execute on function public.claim_author_milestone_seen(integer) to authenticated;
