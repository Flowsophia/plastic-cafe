'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'

function getYoutubeId(url: string) {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([\w-]{11})/)
  return match ? match[1] : null
}

export default function PostDetailPage() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()
  const [post, setPost] = useState<any>(null)
  const [images, setImages] = useState<any[]>([])
  const [comments, setComments] = useState<any[]>([])
  const [newComment, setNewComment] = useState('')
  const [liked, setLiked] = useState(false)
  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      setCurrentUser(user)

      // 조회수 증가
      try { await supabase.rpc('increment_view', { post_id: id }) } catch {}
      
      const { data: postData } = await supabase
        .from('posts')
        .select('*, categories(name)')
        .eq('id', id)
        .single()

      const { data: imageData } = await supabase
        .from('post_images')
        .select('*')
        .eq('post_id', id)

      const { data: commentData } = await supabase
        .from('comments')
        .select('*')
        .eq('post_id', id)
        .order('created_at', { ascending: true })

      if (user) {
        const { data: likeData } = await supabase
          .from('likes')
          .select('id')
          .eq('post_id', id)
          .eq('user_id', user.id)
          .maybeSingle()
        setLiked(!!likeData)
      }

      setPost(postData)
      setImages(imageData || [])
      setComments(commentData || [])
      setLoading(false)
    }
    if (id) load()
  }, [id])

  const toggleLike = async () => {
    if (!currentUser) {
      alert('로그인이 필요합니다.')
      router.push('/login')
      return
    }

    if (liked) {
      await supabase.from('likes').delete().eq('post_id', id).eq('user_id', currentUser.id)
      await supabase.from('posts').update({ like_count: Math.max(0, (post.like_count || 1) - 1) }).eq('id', id)
      setLiked(false)
      setPost({ ...post, like_count: Math.max(0, (post.like_count || 1) - 1) })
    } else {
      await supabase.from('likes').insert({ post_id: id, user_id: currentUser.id })
      await supabase.from('posts').update({ like_count: (post.like_count || 0) + 1 }).eq('id', id)
      setLiked(true)
      setPost({ ...post, like_count: (post.like_count || 0) + 1 })
    }
  }

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser) {
      alert('로그인이 필요합니다.')
      return
    }

    const { error } = await supabase.from('comments').insert({
      post_id: id,
      user_id: currentUser.id,
      content: newComment,
    })

    if (!error) {
      setNewComment('')
      const { data } = await supabase.from('comments').select('*').eq('post_id', id).order('created_at')
      setComments(data || [])
    }
  }

  const handleDelete = async () => {
    if (!confirm('정말 삭제하시겠습니까?')) return
    await supabase.from('posts').delete().eq('id', id)
    router.push('/posts')
  }

  if (loading) return <p className="text-center py-10">불러오는 중...</p>
  if (!post) return <p className="text-center py-10">글을 찾을 수 없습니다.</p>

  const youtubeId = post.youtube_url ? getYoutubeId(post.youtube_url) : null

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <article className="card p-6">
        <div className="flex justify-between items-start">
          <div className="text-sm text-[var(--accent)] mb-2">{post.categories?.name || '일반'}</div>
          {currentUser?.id === post.user_id && (
            <div className="flex gap-2">
              <button onClick={() => router.push(`/posts/${id}/edit`)} className="text-xs text-[var(--accent)] hover:underline">수정</button>
              <button onClick={handleDelete} className="text-xs text-red-500 hover:underline">삭제</button>
            </div>
          )}
        </div>
        <h1 className="text-2xl font-bold mb-4">{post.title}</h1>

        <div className="flex gap-4 text-sm text-[var(--foreground)]/60 mb-4">
          <span>조회 {post.view_count || 0}</span>
          <button onClick={toggleLike} className="flex items-center gap-1">
            <span>{liked ? '❤️' : '🤍'}</span>
            <span>{post.like_count || 0}</span>
          </button>
        </div>

        <div className="prose max-w-none whitespace-pre-wrap text-[var(--foreground)]/90 mb-6">
          {post.content}
        </div>

        {/* 유튜브 */}
        {youtubeId && (
          <div className="my-6 aspect-video">
            <iframe
             src={`https://www.youtube.com/embed/${youtubeId}`}
              className="w-full h-full rounded-lg"
              allowFullScreen
            />
          </div>
        )}

        {/* 이미지들 */}
        {images.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-6">
            {images.map((img) => (
              <img
                key={img.id}
                src={img.image_url}
                alt=""
                className="w-full rounded-lg border border-[var(--border)] object-cover"
              />
            ))}
          </div>
        )}

        <p className="text-xs text-[var(--foreground)]/50 mt-6">
          {new Date(post.created_at).toLocaleString('ko-KR')}
        </p>
      </article>

      <section>
        <h2 className="text-lg font-semibold mb-4">댓글 {comments.length}</h2>
        <div className="space-y-3 mb-6">
          {comments.map((c) => (
            <div key={c.id} className="card p-4">
              <p className="whitespace-pre-wrap">{c.content}</p>
              <p className="text-xs text-[var(--foreground)]/50 mt-2">
                {new Date(c.created_at).toLocaleString('ko-KR')}
              </p>
            </div>
          ))}
        </div>

        <form onSubmit={handleComment} className="card p-4 space-y-3">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="따뜻한 댓글을 남겨 주세요"
            rows={3}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white"
            required
          />
          <button type="submit" className="btn-primary">댓글 등록</button>
        </form>
      </section>
    </div>
  )
}
