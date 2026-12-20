alter table profiles add column if not exists address text;
alter table profiles add column if not exists contact_email text;
alter table profiles add column if not exists school text;
alter table profiles add column if not exists major text;
alter table profiles add column if not exists avatar_url text;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "Public read avatars" on storage.objects;
drop policy if exists "Users upload own avatar" on storage.objects;
create policy "Public read avatars" on storage.objects for select using (bucket_id = 'avatars');
create policy "Users upload own avatar" on storage.objects for insert with check (
  bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]
);
create policy "Users update own avatar" on storage.objects for update using (
  bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]
);

create table if not exists direct_messages (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null,
  to_id uuid not null,
  body text not null,
  created_at timestamptz default now()
);
alter table direct_messages enable row level security;
drop policy if exists "Read own messages" on direct_messages;
drop policy if exists "Send own messages" on direct_messages;
create policy "Read own messages" on direct_messages for select using (
  auth.uid() = from_id or auth.uid() = to_id or public.is_admin()
);
create policy "Send own messages" on direct_messages for insert with check (auth.uid() = from_id);
