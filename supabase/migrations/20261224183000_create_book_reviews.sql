-- Book reviews and ratings. Reviews are independent of chapter comments.
create table if not exists public.book_reviews (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(btrim(body)) between 20 and 2000),
  status text not null default 'visible' check (status in ('visible','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, user_id)
);

create index if not exists book_reviews_book_created_idx
  on public.book_reviews(book_id, created_at desc);
create index if not exists book_reviews_user_idx
  on public.book_reviews(user_id, created_at desc);

alter table public.book_reviews enable row level security;
drop policy if exists "Readers can view published book reviews" on public.book_reviews;
create policy "Readers can view published book reviews"
on public.book_reviews for select to anon, authenticated
using (
  (status = 'visible' and exists(select 1 from public.books b where b.id = book_id and b.status = 'published'))
  or user_id = auth.uid()
  or (auth.uid() is not null and public.is_admin())
);
drop policy if exists "Active readers can review published books" on public.book_reviews;
create policy "Active readers can review published books"
on public.book_reviews for insert to authenticated
with check (
  user_id = auth.uid()
  and status = 'visible'
  and exists(select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active')
  and exists(select 1 from public.books b where b.id = book_id and b.status = 'published' and b.author_id <> auth.uid())
);
drop policy if exists "Readers can update their own book reviews" on public.book_reviews;
create policy "Readers can update their own book reviews"
on public.book_reviews for update to authenticated
using (
  user_id = auth.uid()
  and exists(select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active')
  and exists(select 1 from public.books b where b.id = book_id and b.status = 'published' and b.author_id <> auth.uid())
)
with check (user_id = auth.uid() and status = 'visible');
drop policy if exists "Readers can delete their own book reviews" on public.book_reviews;
create policy "Readers can delete their own book reviews"
on public.book_reviews for delete to authenticated
using (user_id = auth.uid());

grant select on public.book_reviews to anon, authenticated;
grant insert, update, delete on public.book_reviews to authenticated;

-- Include review reports in the existing moderation queue.
alter table public.moderation_reports
  drop constraint if exists moderation_reports_target_type_check;
alter table public.moderation_reports
  add constraint moderation_reports_target_type_check
  check (target_type in ('chapter_comment','community_post','community_comment','book','user','book_review'));

create or replace function public.submit_moderation_report(p_target_type text, p_target_id uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and status = 'active') then raise exception 'account_suspended'; end if;
  if char_length(btrim(coalesce(p_reason,''))) < 3 or char_length(btrim(p_reason)) > 500 then raise exception 'invalid_reason'; end if;
  if p_target_type not in ('chapter_comment','community_post','community_comment','book','user','book_review') then raise exception 'invalid_target'; end if;
  if p_target_type = 'chapter_comment' and not exists(select 1 from public.comments where id=p_target_id) then raise exception 'target_not_found'; end if;
  if p_target_type = 'community_post' and not exists(select 1 from public.community_posts where id=p_target_id) then raise exception 'target_not_found'; end if;
  if p_target_type = 'community_comment' and not exists(select 1 from public.community_comments where id=p_target_id) then raise exception 'target_not_found'; end if;
  if p_target_type = 'book' and not exists(select 1 from public.books where id=p_target_id) then raise exception 'target_not_found'; end if;
  if p_target_type = 'book_review' and not exists(select 1 from public.book_reviews where id=p_target_id and status='visible') then raise exception 'target_not_found'; end if;
  if p_target_type = 'user' and (not exists(select 1 from public.profiles where id=p_target_id) or p_target_id=auth.uid()) then raise exception 'invalid_target'; end if;
  insert into public.moderation_reports(reporter_id,target_type,target_id,reason)
  values(auth.uid(),p_target_type,p_target_id,btrim(p_reason)) returning id into new_id;
  return new_id;
end; $$;

create or replace function public.admin_set_book_review_status(p_review_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin_required'; end if;
  if p_status not in ('visible','hidden') then raise exception 'invalid_status'; end if;
  update public.book_reviews set status=p_status, updated_at=now() where id=p_review_id;
  if not found then raise exception 'review_not_found'; end if;
  insert into public.moderation_actions(admin_id,action,target_type,target_id)
  values(auth.uid(),case when p_status='hidden' then 'hide_review' else 'restore_review' end,'book_review',p_review_id);
end; $$;

revoke all on function public.submit_moderation_report(text,uuid,text) from public, anon;
grant execute on function public.submit_moderation_report(text,uuid,text) to authenticated;
revoke all on function public.admin_set_book_review_status(uuid,text) from public, anon;
grant execute on function public.admin_set_book_review_status(uuid,text) to authenticated;
