// @ts-nocheck
'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

type Post = {
  id: string
  title: string
  created_at: string
  view_count: number
  like_count: number
  categories: { name: string } | null
  post_images: { image_url: string }[]
}

export default function PostsPage() {
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') || ''
  const [posts, setPosts] = useState<Post[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [query, setQuery] = useState(initialQuery)
  const [selectedCategory, setSelectedCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase.from('categories').select('*').then(({ data }) => setCategories(data || []))
  }, [])

  useEffect(() => {
    const fetchPosts = async () => {
      setLoading(true)
      let q = supabase
        .from('posts')
        .select('id, title, created_at, view_count, like_count, categories(name), post_images(image_url)')
        .order('created_at', { ascending: false })
        .limit(30)

      if (selectedCategory) {
        q = q.eq('category_id', selectedCategory)
      }

      if (query.trim()) {
        q = q.or(`title.ilike.%${query}%,content.ilike.%${query}%`)
      }

      const { data } = await q
      setPosts(data || [])
      setLoading(false)
    }
    fetchPosts()
  }, [query, selectedCategory])

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h1 className="text-2xl font-bold">게시판</h1>
        <Link href="/posts/new" className="btn-primary">글쓰기</Link>
      </div>

      {/* 검색 & 필터 */}
      <div className="card p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="제목 또는 내용 검색"
          className="flex-1 px-3 py-2 border border-[var(--border)] rounded-lg bg-white"
        />
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 border border-[var(--border)] rounded-lg bg-white"
        >
          <option value="">전체 카테고리</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-center py-10">불러오는 중...</p>
      ) : (
        <div className="space-y-3">
          {posts.length === 0 && (
            <p className="text-center py-10 text-[var(--foreground)]/60">
              {query ? '검색 결과가 없습니다.' : '아직 글이 없습니다.'}
            </p>
          )}
          {posts.map((post) => (
            <Link key={post.id} href={`/posts/${post.id}`} className="block card p-5 hover:shadow-md transition">
              <div className="flex gap-4">
                {post.post_images?.[0] && (
                  <img
                    src={post.post_images[0].image_url}
                    alt=""
                    className="w-20 h-20 object-cover rounded-lg flex-shrink-0 border border-[var(--border)]"
                  />
                )}
                <div className="flex-1">
                  <div className="text-sm text-[var(--accent)] mb-1">
                    {post.categories?.name || '일반'}
                  </div>
                  <h2 className="font-medium text-lg">{post.title}</h2>
                  <div className="flex gap-4 text-xs text-[var(--foreground)]/50 mt-2">
                    <span>{new Date(post.created_at).toLocaleDateString('ko-KR')}</span>
                    <span>조회 {post.view_count || 0}</span>
                    <span>❤️ {post.like_count || 0}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
