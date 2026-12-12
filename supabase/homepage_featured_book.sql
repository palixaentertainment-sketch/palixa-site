-- Palixia: manually selected homepage hero book.
-- Run in Supabase SQL Editor before using the admin selector.

create table if not exists public.homepage_featured_book (
  id boolean primary key default true check (id = true),
  book_id uuid references public.books(id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

alter table public.homepage_featured_book enable row level security;
drop policy if exists "homepage featured book is public" on public.homepage_featured_book;
create policy "homepage featured book is public"
  on public.homepage_featured_book for select to anon, authenticated using (true);

revoke insert, update, delete on public.homepage_featured_book from anon, authenticated;
grant select on public.homepage_featured_book to anon, authenticated;

create or replace function public.admin_set_homepage_featured_book(p_book_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'admin_required';
  end if;

  if p_book_id is not null and not exists (
    select 1
    from public.books b
    join public.profiles p on p.id = b.author_id
    where b.id = p_book_id
      and b.status = 'published'
      and p.status = 'active'
  ) then
    raise exception 'published_book_required';
  end if;

  insert into public.homepage_featured_book (id, book_id, updated_at, updated_by)
  values (true, p_book_id, now(), auth.uid())
  on conflict (id) do update
    set book_id = excluded.book_id,
        updated_at = excluded.updated_at,
        updated_by = excluded.updated_by;
end;
$$;

revoke all on function public.admin_set_homepage_featured_book(uuid) from public, anon;
grant execute on function public.admin_set_homepage_featured_book(uuid) to authenticated;
