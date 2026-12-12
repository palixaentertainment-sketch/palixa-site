-- Three manually selected homepage carousel books.
create table if not exists public.homepage_featured_books (
  position smallint primary key check (position between 1 and 3),
  book_id uuid not null unique references public.books(id) on delete cascade,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);
alter table public.homepage_featured_books enable row level security;
drop policy if exists "homepage featured books are public" on public.homepage_featured_books;
create policy "homepage featured books are public" on public.homepage_featured_books for select to anon, authenticated using (true);
revoke insert, update, delete on public.homepage_featured_books from anon, authenticated;
grant select on public.homepage_featured_books to anon, authenticated;

create or replace function public.admin_set_homepage_featured_books(p_book_ids uuid[] default '{}'::uuid[])
returns void language plpgsql security definer set search_path = public as $$
declare selected_count integer := coalesce(cardinality(p_book_ids), 0);
begin
  if not public.is_admin() then raise exception 'admin_required'; end if;
  if selected_count > 3 then raise exception 'maximum_three_featured_books'; end if;
  if selected_count <> (select count(distinct x) from unnest(coalesce(p_book_ids, '{}'::uuid[])) as x) then raise exception 'duplicate_featured_books'; end if;
  if selected_count > 0 and exists (
    select 1 from unnest(p_book_ids) as selected(book_id)
    left join public.books b on b.id = selected.book_id and b.status = 'published'
    left join public.profiles p on p.id = b.author_id and p.status = 'active'
    where b.id is null or p.id is null
  ) then raise exception 'published_book_required'; end if;
  delete from public.homepage_featured_books;
  insert into public.homepage_featured_books (position, book_id, updated_at, updated_by)
  select ordinality::smallint, book_id, now(), auth.uid()
  from unnest(coalesce(p_book_ids, '{}'::uuid[])) with ordinality as selected(book_id, ordinality);
end;
$$;
revoke all on function public.admin_set_homepage_featured_books(uuid[]) from public, anon;
grant execute on function public.admin_set_homepage_featured_books(uuid[]) to authenticated;

insert into public.homepage_featured_books (position, book_id, updated_at, updated_by)
select 1, old.book_id, coalesce(old.updated_at, now()), old.updated_by
from public.homepage_featured_book old
join public.books b on b.id = old.book_id and b.status = 'published'
where old.id = true and old.book_id is not null
on conflict (position) do nothing;
