-- Palixia passage-level reactions and comments.
-- Run this migration in the Supabase SQL Editor before enabling the reader UI.

create table if not exists public.passage_reactions (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  passage_key text not null check (char_length(passage_key) between 1 and 160),
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null check (reaction in ('❤️','😂','😭','😮','😍','👏','😢','🔥')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (chapter_id, passage_key, user_id)
);

create index if not exists passage_reactions_chapter_passage_idx
  on public.passage_reactions (chapter_id, passage_key);

create table if not exists public.passage_comments (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  passage_key text not null check (char_length(passage_key) between 1 and 160),
  quote text check (quote is null or char_length(quote) <= 500),
  body text not null check (char_length(trim(body)) between 1 and 1000),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists passage_comments_chapter_passage_idx
  on public.passage_comments (chapter_id, passage_key, created_at);

alter table public.passage_reactions enable row level security;
alter table public.passage_comments enable row level security;

drop policy if exists "Passage reactions are publicly readable" on public.passage_reactions;
create policy "Passage reactions are publicly readable"
  on public.passage_reactions for select using (true);

drop policy if exists "Readers can add their own passage reactions" on public.passage_reactions;
create policy "Readers can add their own passage reactions"
  on public.passage_reactions for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Readers can change their own passage reactions" on public.passage_reactions;
create policy "Readers can change their own passage reactions"
  on public.passage_reactions for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Readers can remove their own passage reactions" on public.passage_reactions;
create policy "Readers can remove their own passage reactions"
  on public.passage_reactions for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Passage comments are publicly readable" on public.passage_comments;
create policy "Passage comments are publicly readable"
  on public.passage_comments for select using (true);

drop policy if exists "Readers can add their own passage comments" on public.passage_comments;
create policy "Readers can add their own passage comments"
  on public.passage_comments for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Readers can delete their own passage comments" on public.passage_comments;
create policy "Readers can delete their own passage comments"
  on public.passage_comments for delete to authenticated
  using (auth.uid() = user_id);

grant select on public.passage_reactions, public.passage_comments to anon, authenticated;
grant insert, update, delete on public.passage_reactions to authenticated;
grant insert, delete on public.passage_comments to authenticated;
