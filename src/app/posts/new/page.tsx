'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const levels = [
  { id: 'student', label: '학생', rank: 1, note: '승인된 회원 모두가 볼 수 있습니다.' },
  { id: 'industry', label: '업종 종사자', rank: 2, note: '업종 종사자, 준전문가, 전문가만 볼 수 있습니다.' },
  { id: 'semi', label: '준전문가', rank: 3, note: '준전문가와 전문가만 볼 수 있습니다.' },
  { id: 'expert', label: '전문가', rank: 4, note: '전문가만 볼 수 있습니다.' },
]

export default function NewPostPage() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [visibilityLevel, setVisibilityLevel] = useState('student')
  const [myRank, setMyRank] = useState(1)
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
    supabase.auth.getUser().then(async ({ data }) => {
      const user = data.user
      if (!user) return
      const { data: profile } = await supabase
        .from('profiles')
        .select('member_level, is_admin')
        .eq('id', user.id)
        .single()
      if (profile?.is_admin) {
        setMyRank(4)
        return
      }
      const found = levels.find((item) => item.id === profile?.member_level)
      setMyRank(found?.rank || 1)
    })
  }, [])

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    setImageFiles(files)
    setImagePreviews(files.map((f) => URL.createObjectURL(f)))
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

    let cleanYoutube = youtubeUrl.trim()
    if (cleanYoutube && !extractYoutubeId(cleanYoutube)) {
      alert('올바른 유튜브 링크를 입력해 주세요.')
      setLoading(false)
      return
    }

    const { data: post, error: postError } = await supabase
      .from('posts')
      .insert({
        title,
        content,
        category_id: categoryId || null,
        user_id: user.id,
        youtube_url: cleanYoutube || null,
        visibility_level: visibilityLevel,
      })
      .select()
      .single()

    if (postError || !post) {
      alert(postError?.message || '글 작성 실패')
      setLoading(false)
      return
    }

    if (imageFiles.length > 0) {
      const uploads = await Promise.all(
        imageFiles.map(async (file, i) => {
          const ext = file.name.split('.').pop()
          const fileName = `${user.id}/${post.id}/${Date.now()}_${i}.${ext}`
          const { error } = await supabase.storage.from('post-images').upload(fileName, file)
          if (error) return null
          const { data: { publicUrl } } = supabase.storage.from('post-images').getPublicUrl(fileName)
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

  const choices = levels.filter((item) => item.rank <= myRank)
  const selected = levels.find((item) => item.id === visibilityLevel)

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">새 글 작성</h1>
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div>
          <label className="block text-sm mb-1">이 글을 볼 수 있는 등급</label>
          <select
            value={visibilityLevel}
            onChange={(e) => setVisibilityLevel(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white"
          >
            {choices.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
          <p className="text-xs mt-1 text-[var(--foreground)]/60">{selected?.note}</p>
        </div>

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
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white" required />
        </div>

        <div>
          <label className="block text-sm mb-1">내용</label>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={8} className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white" required />
        </div>

        <div>
          <label className="block text-sm mb-1">유튜브 링크 (선택)</label>
          <input type="url" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white" />
        </div>

        <div>
          <label className="block text-sm mb-1">이미지 첨부 (여러 장 가능)</label>
          <input type="file" accept="image/*" multiple onChange={handleImageChange} className="w-full text-sm" />
          {imagePreviews.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {imagePreviews.map((src, i) => (
                <img key={i} src={src} alt="" className="h-24 w-full object-cover rounded-lg border" />
              ))}
            </div>
          )}
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full" style={{ color: '#ffffff' }}>
          {loading ? '작성 중...' : '등록하기'}
        </button>
      </form>
    </div>
  )
}
