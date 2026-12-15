// @ts-nocheck
'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function NewPostPage() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [categories, setCategories] = useState<{id: string, name: string}[]>([])
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    supabase.from('categories').select('id, name').then(({ data }) => {
      if (data) setCategories(data)
    })
  }, [])

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    setImageFiles(files)
    setImagePreviews(files.map(f => URL.createObjectURL(f)))
  }

  const extractYoutubeId = (url: string) => {
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([\w-]{11})/)
    return match ? match[1] : null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      alert('로그인이 필요합니다.')
      router.push('/login')
      setLoading(false)
      return
    }

    // 유튜브 ID 검증
    let cleanYoutube = youtubeUrl.trim()
    if (cleanYoutube && !extractYoutubeId(cleanYoutube)) {
      alert('올바른 유튜브 링크를 입력해 주세요.')
      setLoading(false)
      return
    }

    // 게시글 생성
    const { data: post, error: postError } = await supabase
      .from('posts')
      .insert({
        title,
        content,
        category_id: categoryId || null,
        user_id: user.id,
        youtube_url: cleanYoutube || null,
      })
      .select()
      .single()

    if (postError || !post) {
      alert(postError?.message || '글 작성 실패')
      setLoading(false)
      return
    }

    // 여러 이미지 업로드
    if (imageFiles.length > 0) {
      const uploads = await Promise.all(
        imageFiles.map(async (file, i) => {
          const ext = file.name.split('.').pop()
          const fileName = `${user.id}/${post.id}/${Date.now()}_${i}.${ext}`
          const { error } = await supabase.storage
            .from('post-images')
            .upload(fileName, file)

          if (error) return null

          const { data: { publicUrl } } = supabase.storage
            .from('post-images')
            .getPublicUrl(fileName)

          return { post_id: post.id, image_url: publicUrl }
        })
      )

      const validImages = uploads.filter(Boolean)
      if (validImages.length > 0) {
        await supabase.from('post_images').insert(validImages)
      }
    }

    router.push(`/posts/${post.id}`)
    setLoading(false)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">새 글 작성</h1>
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div>
          <label className="block text-sm mb-1">카테고리</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white"
          >
            <option value="">선택 안 함</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm mb-1">제목</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white"
            required
          />
        </div>

        <div>
          <label className="block text-sm mb-1">내용</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={8}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white"
            required
          />
        </div>

        <div>
          <label className="block text-sm mb-1">유튜브 링크 (선택)</label>
          <input
            type="url"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white"
          />
        </div>

        <div>
          <label className="block text-sm mb-1">이미지 첨부 (여러 장 가능)</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageChange}
            className="w-full text-sm"
          />
          {imagePreviews.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {imagePreviews.map((src, i) => (
                <img key={i} src={src} alt="" className="h-24 w-full object-cover rounded-lg border" />
              ))}
            </div>
          )}
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? '작성 중...' : '등록하기'}
        </button>
      </form>
    </div>
  )
}
