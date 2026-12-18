-- Top ranked books: count distinct readers with recorded chapter activity in each window.
-- New books compete on readers per day during their first 14 days.
create or replace function public.top_ranked_books(
  p_window text default 'week',
  p_limit integer default 20
)
returns table (
  id uuid,
  title text,
  author_name text,
  genre_name text,
  cover_url text,
  created_at timestamptz,
  read_count bigint,
  is_new boolean,
  rank_score numeric
)
language sql
stable
security definer
set search_path = public
as $$
  with book_activity as (
    select
      c.book_id,
      count(distinct cr.user_id)::bigint as reader_count
    from public.chapter_reads cr
    join public.chapters c on c.id = cr.chapter_id
    where
      p_window = 'all'
      or (p_window = 'month' and cr.created_at >= now() - interval '30 days')
      or (p_window = 'week' and cr.created_at >= now() - interval '7 days')
    group by c.book_id
  ),
  ranked as (
    select
      bc.id,
      bc.title,
      bc.author_name,
      bc.genre_name,
      bc.cover_url,
      bc.created_at,
      coalesce(ba.reader_count, 0)::bigint as read_count,
      (bc.created_at >= now() - interval '14 days') as is_new,
      case
        when bc.created_at >= now() - interval '14 days'
          then coalesce(ba.reader_count, 0)::numeric
            / greatest(extract(epoch from (now() - bc.created_at)) / 86400.0, 1.0)
        else coalesce(ba.reader_count, 0)::numeric
      end as rank_score
    from public.book_cards bc
    left join book_activity ba on ba.book_id = bc.id
  )
  select
    r.id, r.title, r.author_name, r.genre_name, r.cover_url,
    r.created_at, r.read_count, r.is_new, r.rank_score
  from ranked r
  where r.read_count > 0
  order by r.rank_score desc, r.read_count desc, r.created_at desc
  limit greatest(1, least(coalesce(p_limit, 20), 20));
$$;

grant execute on function public.top_ranked_books(text, integer) to anon, authenticated;
