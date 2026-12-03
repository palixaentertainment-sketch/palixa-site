-- Admin-only displayed support for Community posts.
-- These adjustments are separate from genuine user likes and never create fake users/likes.

create table if not exists public.community_like_adjustments (
  post_id uuid primary key references public.community_posts(id) on delete cascade,
  adjustment_count integer not null default 0 check (adjustment_count >= 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

create table if not exists public.community_like_adjustment_audit (
  id bigint generated always as identity primary key,
  post_id uuid not null references public.community_posts(id) on delete cascade,
  previous_count integer not null,
  new_count integer not null,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.community_like_adjustments enable row level security;
alter table public.community_like_adjustment_audit enable row level security;

drop policy if exists "Anyone can read community like adjustments" on public.community_like_adjustments;
create policy "Anyone can read community like adjustments"
  on public.community_like_adjustments for select to anon, authenticated using (true);

drop policy if exists "Admins can read community like adjustment history" on public.community_like_adjustment_audit;
create policy "Admins can read community like adjustment history"
  on public.community_like_adjustment_audit for select to authenticated using (public.is_admin());

revoke all on public.community_like_adjustments, public.community_like_adjustment_audit from anon, authenticated;
grant select on public.community_like_adjustments to anon, authenticated;
grant select on public.community_like_adjustment_audit to authenticated;

create or replace function public.admin_set_community_like_adjustment(
  p_post_id uuid,
  p_adjustment_count integer
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_previous integer := 0;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_adjustment_count is null or p_adjustment_count < 0 or p_adjustment_count > 1000000 then
    raise exception 'Enter an adjustment between 0 and 1,000,000';
  end if;
  if not exists (select 1 from public.community_posts where id = p_post_id) then
    raise exception 'Community post not found';
  end if;

  select adjustment_count into v_previous
  from public.community_like_adjustments where post_id = p_post_id
  for update;
  v_previous := coalesce(v_previous, 0);

  insert into public.community_like_adjustments(post_id, adjustment_count, updated_at, updated_by)
  values (p_post_id, p_adjustment_count, now(), auth.uid())
  on conflict (post_id) do update
    set adjustment_count = excluded.adjustment_count,
        updated_at = now(),
        updated_by = auth.uid();

  if v_previous <> p_adjustment_count then
    insert into public.community_like_adjustment_audit(post_id, previous_count, new_count, changed_by)
    values (p_post_id, v_previous, p_adjustment_count, auth.uid());
  end if;
  return p_adjustment_count;
end;
$$;

revoke all on function public.admin_set_community_like_adjustment(uuid, integer) from public, anon;
grant execute on function public.admin_set_community_like_adjustment(uuid, integer) to authenticated;
