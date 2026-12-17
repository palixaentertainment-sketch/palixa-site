create table public.private_book_notes (
  book_id uuid primary key references public.books(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.private_book_notes enable row level security;

revoke all on public.private_book_notes from anon;
grant select, insert, update, delete on public.private_book_notes to authenticated;

create policy "Authors read their own private book notes"
on public.private_book_notes
for select
to authenticated
using (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.books b
    where b.id = private_book_notes.book_id
      and b.author_id = (select auth.uid())
  )
);

create policy "Authors create their own private book notes"
on public.private_book_notes
for insert
to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.books b
    where b.id = private_book_notes.book_id
      and b.author_id = (select auth.uid())
  )
);

create policy "Authors update their own private book notes"
on public.private_book_notes
for update
to authenticated
using (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.books b
    where b.id = private_book_notes.book_id
      and b.author_id = (select auth.uid())
  )
)
with check (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.books b
    where b.id = private_book_notes.book_id
      and b.author_id = (select auth.uid())
  )
);

create policy "Authors delete their own private book notes"
on public.private_book_notes
for delete
to authenticated
using (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.books b
    where b.id = private_book_notes.book_id
      and b.author_id = (select auth.uid())
  )
);
