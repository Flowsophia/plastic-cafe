create table if not exists site_visits (
  id uuid primary key default gen_random_uuid(),
  visited_at timestamptz default now(),
  ip text,
  country_header text,
  city text,
  referrer text,
  path text,
  timezone text,
  language text
);
alter table site_visits enable row level security;
drop policy if exists "Anyone insert visit" on site_visits;
drop policy if exists "Admin read visits" on site_visits;
create policy "Anyone insert visit" on site_visits for insert with check (true);
create policy "Admin read visits" on site_visits for select using (
  exists (select 1 from profiles where profiles.id = auth.uid() and profiles.is_admin = true)
);
