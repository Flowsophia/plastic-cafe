-- Plastic Cafe 스키마 (업데이트 버전)
-- Supabase SQL Editor에서 실행하세요.
-- 기존 테이블이 있으면 충돌 없이 동작하도록 작성했습니다.

-- 카테고리
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz default now()
);

-- 게시글
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  category_id uuid references categories(id),
  title text not null,
  content text not null,
  youtube_url text,
  view_count integer default 0,
  like_count integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 게시글 이미지 (여러 장)
create table if not exists post_images (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade not null,
  image_url text not null,
  created_at timestamptz default now()
);

-- 좋아요
create table if not exists likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(post_id, user_id)
);

-- 댓글
create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  content text not null,
  created_at timestamptz default now()
);

-- 기존 컬럼 추가 (이미 있는 경우 무시)
alter table posts add column if not exists youtube_url text;
alter table posts add column if not exists view_count integer default 0;
alter table posts add column if not exists like_count integer default 0;

-- RLS
alter table posts enable row level security;
alter table comments enable row level security;
alter table categories enable row level security;
alter table post_images enable row level security;
alter table likes enable row level security;

-- 정책
drop policy if exists "Public read posts" on posts;
create policy "Public read posts" on posts for select using (true);

drop policy if exists "Auth insert posts" on posts;
create policy "Auth insert posts" on posts for insert with check (auth.uid() = user_id);

drop policy if exists "Owner update posts" on posts;
create policy "Owner update posts" on posts for update using (auth.uid() = user_id);

drop policy if exists "Owner delete posts" on posts;
create policy "Owner delete posts" on posts for delete using (auth.uid() = user_id);

drop policy if exists "Public read comments" on comments;
create policy "Public read comments" on comments for select using (true);

drop policy if exists "Auth insert comments" on comments;
create policy "Auth insert comments" on comments for insert with check (auth.uid() = user_id);

drop policy if exists "Public read categories" on categories;
create policy "Public read categories" on categories for select using (true);

drop policy if exists "Public read images" on post_images;
create policy "Public read images" on post_images for select using (true);

drop policy if exists "Auth insert images" on post_images;
create policy "Auth insert images" on post_images for insert with check (true);

drop policy if exists "Public read likes" on likes;
create policy "Public read likes" on likes for select using (true);

drop policy if exists "Auth insert likes" on likes;
create policy "Auth insert likes" on likes for insert with check (auth.uid() = user_id);

drop policy if exists "Auth delete likes" on likes;
create policy "Auth delete likes" on likes for delete using (auth.uid() = user_id);

-- 기본 카테고리
insert into categories (name, slug, description) values
  ('자유게시판', 'free', '일상과 잡담'),
  ('질문&답변', 'qna', '기술 문제 해결'),
  ('노하우·팁', 'tips', '실무 팁 공유'),
  ('소재·수지', 'materials', 'PE, PP, PVC, PET 등'),
  ('성형·가공', 'process', '사출, 압출 등'),
  ('불량·트러블슈팅', 'trouble', '불량 원인 분석'),
  ('금형·장비', 'equipment', '금형과 설비'),
on conflict (name) do nothing;

-- 프로필
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text,
  bio text,
  avatar_url text,
  is_admin boolean default false,
  created_at timestamptz default now()
);

-- 알림
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null,
  post_id uuid references posts(id) on delete cascade,
  message text not null,
  is_read boolean default false,
  created_at timestamptz default now()
);

alter table profiles enable row level security;
alter table notifications enable row level security;

drop policy if exists "Public read profiles" on profiles;
create policy "Public read profiles" on profiles for select using (true);
drop policy if exists "Owner update profile" on profiles;
create policy "Owner update profile" on profiles for update using (auth.uid() = id);
drop policy if exists "Owner insert profile" on profiles;
create policy "Owner insert profile" on profiles for insert with check (auth.uid() = id);

drop policy if exists "Own notifications" on notifications;
create policy "Own notifications" on notifications for select using (auth.uid() = user_id);
drop policy if exists "Update own notifications" on notifications;
create policy "Update own notifications" on notifications for update using (auth.uid() = user_id);
