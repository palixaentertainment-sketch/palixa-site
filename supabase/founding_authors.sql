-- Palixia Founding Authors directory and admin selection.
-- Run this migration in Supabase SQL Editor after deploying the application code.

create table if not exists public.founding_authors (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null unique references public.profiles(id) on delete cascade,
  featured_book_id uuid not null references public.books(id) on delete restrict,
  bio_override text check (char_length(bio_override) <= 500),
  genre_label text check (char_length(genre_label) <= 80),
  position integer not null default 0,
  weekly_chapter_commitment_verified boolean not null default false,
  reader_replies_verified boolean not null default false,
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint founding_authors_publish_checks check (
    not is_published
    or (weekly_chapter_commitment_verified and reader_replies_verified)
  )
);

create index if not exists founding_authors_public_order_idx
  on public.founding_authors (is_published, position, created_at);

alter table public.founding_authors enable row level security;

drop policy if exists "public read published founding authors" on public.founding_authors;
create policy "public read published founding authors"
  on public.founding_authors for select
  using (is_published = true or public.is_admin());

drop policy if exists "admins manage founding authors" on public.founding_authors;
create policy "admins manage founding authors"
  on public.founding_authors for all
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.founding_authors to anon, authenticated;
grant insert, update, delete on public.founding_authors to authenticated;

create or replace function public.set_founding_author_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists founding_authors_updated_at on public.founding_authors;
create trigger founding_authors_updated_at
before update on public.founding_authors
for each row execute function public.set_founding_author_updated_at();

-- Keep the selected story tied to the selected author and require a published book.
create or replace function public.validate_founding_author_book()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.books b
    join public.profiles p on p.id = b.author_id
    where b.id = new.featured_book_id
      and b.author_id = new.author_id
      and b.status = 'published'
      and p.role in ('author', 'admin')
      and p.status = 'active'
  ) then
    raise exception 'Choose a published book belonging to this active author.';
  end if;
  return new;
end;
$$;

drop trigger if exists founding_authors_validate_book on public.founding_authors;
create trigger founding_authors_validate_book
before insert or update of author_id, featured_book_id on public.founding_authors
for each row execute function public.validate_founding_author_book();
