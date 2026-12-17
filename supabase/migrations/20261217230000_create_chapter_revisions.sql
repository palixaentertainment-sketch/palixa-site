create table if not exists public.chapter_revisions (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists chapter_revisions_chapter_created_idx
  on public.chapter_revisions (chapter_id, created_at desc);

alter table public.chapter_revisions enable row level security;

create policy "Authors can read their chapter revisions"
  on public.chapter_revisions for select
  to authenticated
  using (
    author_id = (select auth.uid())
    and exists (
      select 1
      from public.chapters c
      join public.books b on b.id = c.book_id
      where c.id = chapter_revisions.chapter_id
        and b.author_id = (select auth.uid())
    )
  );

create policy "Authors can add their chapter revisions"
  on public.chapter_revisions for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1
      from public.chapters c
      join public.books b on b.id = c.book_id
      where c.id = chapter_revisions.chapter_id
        and b.author_id = (select auth.uid())
    )
  );

create policy "Authors can delete their chapter revisions"
  on public.chapter_revisions for delete
  to authenticated
  using (
    author_id = (select auth.uid())
    and exists (
      select 1
      from public.chapters c
      join public.books b on b.id = c.book_id
      where c.id = chapter_revisions.chapter_id
        and b.author_id = (select auth.uid())
    )
  );

grant select, insert, delete on public.chapter_revisions to authenticated;
revoke all on public.chapter_revisions from anon;