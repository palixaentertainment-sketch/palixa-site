-- Palixia Word Journey: secure published-word totals for authors and administrators.
-- Counts text chapters only, and only when both the chapter and its book are published.
-- HTML markup is removed before counting; drafts, unpublished books and comic pages are excluded.

create or replace function public.author_published_word_count()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum((
    select count(*)::bigint
    from regexp_matches(
      replace(
        replace(
          replace(
            regexp_replace(coalesce(c.content, ''), '<[^>]*>', ' ', 'g'),
            '&nbsp;', ' '
          ),
          '&#160;', ' '
        ),
        '&amp;', '&'
      ),
      $re$[[:alnum:]]+([’'][[:alnum:]]+)*$re$,
      'g'
    )
  )), 0)::bigint
  from public.books b
  join public.chapters c on c.book_id = b.id
  where b.author_id = auth.uid()
    and b.status = 'published'
    and b.book_type = 'text'
    and c.status = 'published'
    and auth.uid() is not null;
$$;

revoke all on function public.author_published_word_count() from public;
grant execute on function public.author_published_word_count() to authenticated;

create or replace function public.admin_author_word_stats()
returns table (
  author_id uuid,
  author_name text,
  username text,
  total_words bigint,
  published_chapters bigint,
  published_books bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.name,
    p.username,
    coalesce((
      select sum((
        select count(*)::bigint
        from regexp_matches(
          replace(
            replace(
              replace(
                regexp_replace(coalesce(c.content, ''), '<[^>]*>', ' ', 'g'),
                '&nbsp;', ' '
              ),
              '&#160;', ' '
            ),
            '&amp;', '&'
          ),
          $re$[[:alnum:]]+([’'][[:alnum:]]+)*$re$,
          'g'
        )
      ))
      from public.books b
      join public.chapters c on c.book_id = b.id
      where b.author_id = p.id
        and b.status = 'published'
        and b.book_type = 'text'
        and c.status = 'published'
    ), 0)::bigint,
    (
      select count(*)::bigint
      from public.books b
      join public.chapters c on c.book_id = b.id
      where b.author_id = p.id
        and b.status = 'published'
        and b.book_type = 'text'
        and c.status = 'published'
    ),
    (
      select count(distinct b.id)::bigint
      from public.books b
      join public.chapters c on c.book_id = b.id
      where b.author_id = p.id
        and b.status = 'published'
        and b.book_type = 'text'
        and c.status = 'published'
    )
  from public.profiles p
  where p.role in ('author', 'admin')
    and public.is_admin()
  order by 4 desc, p.name asc;
$$;

revoke all on function public.admin_author_word_stats() from public;
grant execute on function public.admin_author_word_stats() to authenticated;
