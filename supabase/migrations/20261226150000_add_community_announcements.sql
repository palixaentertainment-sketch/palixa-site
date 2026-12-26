-- Add a dedicated space for official Palixia updates.
-- Members can read announcements, but only active admins can publish or edit them.

alter table public.community_posts
  drop constraint if exists community_posts_category_check;

alter table public.community_posts
  add constraint community_posts_category_check
  check (category in (
    'reading-room',
    'writers-corner',
    'share-your-work',
    'comics-art',
    'general',
    'announcements'
  ));

drop policy if exists "community create own posts" on public.community_posts;
create policy "community create own posts" on public.community_posts
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'visible'
    and (category <> 'announcements' or public.is_admin())
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.status = 'active'
    )
    and (
      book_id is null
      or exists (
        select 1 from public.books b
        where b.id = book_id and b.status = 'published'
      )
    )
  );

drop policy if exists "community edit own posts" on public.community_posts;
create policy "community edit own posts" on public.community_posts
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (
    (user_id = auth.uid() or public.is_admin())
    and (category <> 'announcements' or public.is_admin())
  );
