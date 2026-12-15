'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'

export default function EditPostPage() {
  const params = useParams()
  const id = params.id as string
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data: post } = await supabase
        .from('posts')
        .select('*')
        .eq('id', id)
        .single()

      if (!post || post.user_id !== user.id) {
        alert('수정 권한이 없습니다.')
        router.push('/posts')
        return
      }

      setTitle(post.title)
      setContent(post.content)
      setYoutubeUrl(post.youtube_url || '')
      setLoading(false)
    }
    load()
  }, [id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase
      .from('posts')
      .update({
        title,
        content,
        youtube_url: youtubeUrl || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (error) {
      alert(error.message)
    } else {
      router.push(`/posts/${id}`)
    }
  }

  if (loading) return <p className="text-center py-10">불러오는 중...</p>

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">글 수정</h1>
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div>
          <label className="block text-sm mb-1">제목</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg"
            required
          />
        </div>
        <div>
          <label className="block text-sm mb-1">내용</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={10}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg"
            required
          />
        </div>
        <div>
          <label className="block text-sm mb-1">유튜브 링크</label>
          <input
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg"
          />
        </div>
        <button type="submit" className="btn-primary">수정 완료</button>
      </form>
    </div>
  )
}
