-- Persistent reader shelves for the three-shelf Library design.
create table if not exists public.reader_book_shelves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  shelf text not null check (shelf in ('reading', 'want', 'finished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, book_id)
);

create index if not exists reader_book_shelves_user_shelf_updated_idx
  on public.reader_book_shelves (user_id, shelf, updated_at desc);

alter table public.reader_book_shelves enable row level security;

drop policy if exists "read own book shelves" on public.reader_book_shelves;
create policy "read own book shelves" on public.reader_book_shelves
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "insert own book shelves" on public.reader_book_shelves;
create policy "insert own book shelves" on public.reader_book_shelves
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "update own book shelves" on public.reader_book_shelves;
create policy "update own book shelves" on public.reader_book_shelves
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "delete own book shelves" on public.reader_book_shelves;
create policy "delete own book shelves" on public.reader_book_shelves
  for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.reader_book_shelves to authenticated;

-- Preserve existing progress and saved books when creating the new shelf model.
insert into public.reader_book_shelves (user_id, book_id, shelf, updated_at)
select user_id, book_id,
  case when progress >= 100 then 'finished' else 'reading' end,
  coalesce(updated_at, now())
from public.reading_progress
on conflict (user_id, book_id) do nothing;

insert into public.reader_book_shelves (user_id, book_id, shelf, updated_at)
select bm.user_id, bm.book_id, 'want', coalesce(bm.created_at, now())
from public.bookmarks bm
where bm.chapter_id is null
on conflict (user_id, book_id) do nothing;
