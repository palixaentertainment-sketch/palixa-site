drop policy if exists "site settings are public" on public.site_settings;
create policy "public can read About founder photo setting"
  on public.site_settings for select
  to anon, authenticated
  using (key = 'about_founder_photo');
