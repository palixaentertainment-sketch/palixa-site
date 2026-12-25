create table public.author_book_workspaces (
  book_id uuid primary key references public.books(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  workspace jsonb not null default jsonb_build_object(
    'outline', '[]'::jsonb,
    'characters', '[]'::jsonb,
    'timeline', '[]'::jsonb,
    'ideas', '[]'::jsonb
  ),
  updated_at timestamptz not null default now(),
  constraint author_book_workspaces_workspace_is_object
    check (jsonb_typeof(workspace) = 'object')
);

alter table public.author_book_workspaces enable row level security;

revoke all on public.author_book_workspaces from anon;
grant select, insert, update, delete on public.author_book_workspaces to authenticated;

create policy "Authors read their own book workspaces"
on public.author_book_workspaces
for select
to authenticated
using (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.books b
    where b.id = author_book_workspaces.book_id
      and b.author_id = (select auth.uid())
  )
);

create policy "Authors create their own book workspaces"
on public.author_book_workspaces
for insert
to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.books b
    where b.id = author_book_workspaces.book_id
      and b.author_id = (select auth.uid())
  )
);

create policy "Authors update their own book workspaces"
on public.author_book_workspaces
for update
to authenticated
using (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.books b
    where b.id = author_book_workspaces.book_id
      and b.author_id = (select auth.uid())
  )
)
with check (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.books b
    where b.id = author_book_workspaces.book_id
      and b.author_id = (select auth.uid())
  )
);

create policy "Authors delete their own book workspaces"
on public.author_book_workspaces
for delete
to authenticated
using (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.books b
    where b.id = author_book_workspaces.book_id
      and b.author_id = (select auth.uid())
  )
);
