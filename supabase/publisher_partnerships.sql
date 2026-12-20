-- Palixia Publisher Partnerships application intake.
-- Run once in Supabase SQL Editor before enabling the public application form.
-- Applicant records are private: public visitors can submit, but only admins can read or review them.

create table if not exists public.publisher_applications (
  id uuid primary key default gen_random_uuid(),
  publisher_name text not null check (char_length(trim(publisher_name)) between 2 and 160),
  country text not null check (char_length(trim(country)) between 2 and 100),
  website text check (website is null or char_length(website) <= 300),
  description text not null check (char_length(trim(description)) between 20 and 1500),
  contact_name text not null check (char_length(trim(contact_name)) between 2 and 120),
  contact_role text check (contact_role is null or char_length(contact_role) <= 120),
  contact_email text not null check (char_length(contact_email) between 5 and 254),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 40),
  book_submissions jsonb not null check (
    jsonb_typeof(book_submissions) = 'array'
    and jsonb_array_length(book_submissions) between 1 and 3
    and pg_column_size(book_submissions) <= 20000
  ),
  rights_confirmed boolean not null default false check (rights_confirmed = true),
  contact_consent boolean not null default false check (contact_consent = true),
  status text not null default 'pending' check (status in ('pending', 'reviewing', 'approved', 'declined')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.publisher_applications enable row level security;

revoke all on public.publisher_applications from public, anon, authenticated;
grant insert on public.publisher_applications to anon, authenticated;
grant select on public.publisher_applications to authenticated;
grant update (status, admin_note, updated_at) on public.publisher_applications to authenticated;

drop policy if exists "public can submit publisher applications" on public.publisher_applications;
create policy "public can submit publisher applications"
  on public.publisher_applications for insert to anon, authenticated
  with check (
    status = 'pending'
    and rights_confirmed = true
    and contact_consent = true
    and jsonb_typeof(book_submissions) = 'array'
    and jsonb_array_length(book_submissions) between 1 and 3
  );

drop policy if exists "admins can view publisher applications" on public.publisher_applications;
create policy "admins can view publisher applications"
  on public.publisher_applications for select to authenticated
  using (public.is_admin());

drop policy if exists "admins can update publisher applications" on public.publisher_applications;
create policy "admins can update publisher applications"
  on public.publisher_applications for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists publisher_applications_created_at_idx
  on public.publisher_applications (created_at desc);
create index if not exists publisher_applications_status_idx
  on public.publisher_applications (status);
