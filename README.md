# Plastic Cafe - 플라스틱 노하우 공유 카페

플라스틱 기술 노하우를 서로 나누고 질문하는 따뜻한 커뮤니티 사이트입니다.

## 기술 스택
- Next.js (App Router)
- Supabase (인증 + DB + Storage)
- Tailwind CSS

## 시작하기

1. Supabase 프로젝트 생성 (https://supabase.com)
2. `.env.local` 파일 생성 후 아래 내용 입력
   ```
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
3. `supabase/schema.sql` 내용을 Supabase SQL Editor에서 실행
4. 의존성 설치 후 실행
   ```bash
   npm install
   npm run dev
   ```

## 단계별 개발 계획
- **Step 1** (현재): 회원가입, 글쓰기, 댓글
- **Step 2**: 이미지 업로드, 유튜브 임베드, 좋아요
- **Step 3**: 검색, 알림, 태그
- **Step 4**: 관리자 기능, 성능 최적화

## Supabase Storage 설정 (이미지 업로드용)

1. Supabase 대시보드 → Storage → New bucket
2. 이름: `post-images`
3. Public bucket으로 설정 (또는 정책 추가)
4. Policies에서 다음 정책 추가 (또는 SQL로):

```sql
-- Storage 정책 (post-images 버킷)
create policy "Public read images"
on storage.objects for select
using (bucket_id = 'post-images');

create policy "Auth upload images"
on storage.objects for insert
with check (bucket_id = 'post-images' and auth.role() = 'authenticated');
```

기존 프로젝트가 있다면 SQL Editor에서 아래도 실행:
```sql
alter table posts add column if not exists image_url text;
```
