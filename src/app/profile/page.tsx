'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null)
  const [nickname, setNickname] = useState('')
  const [bio, setBio] = useState('')
  const [posts, setPosts] = useState<any[]>([])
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

      // 프로필 로드 또는 생성
      let { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (!profileData) {
        const { data: newProfile } = await supabase
          .from('profiles')
          .insert({ id: user.id, nickname: user.email?.split('@')[0] })
          .select()
          .single()
        profileData = newProfile
      }

      setProfile(profileData)
      setNickname(profileData?.nickname || '')
      setBio(profileData?.bio || '')

      // 내 글
      const { data: myPosts } = await supabase
        .from('posts')
        .select('id, title, created_at, view_count, like_count')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      setPosts(myPosts || [])
      setLoading(false)
    }
    load()
  }, [])

  const saveProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('profiles').upsert({
      id: user.id,
      nickname,
      bio,
    })
    alert('프로필이 저장되었습니다.')
  }

  if (loading) return <p className="text-center py-10">불러오는 중...</p>

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold">내 프로필</h1>

      <div className="card p-6 space-y-4">
        <div>
          <label className="block text-sm mb-1">닉네임</label>
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">소개</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg"
          />
        </div>
        <button onClick={saveProfile} className="btn-primary">저장</button>
      </div>

      <section>
        <h2 className="text-lg font-semibold mb-4">내가 쓴 글</h2>
        <div className="space-y-2">
          {posts.map((p) => (
            <Link key={p.id} href={`/posts/${p.id}`} className="block card p-4 hover:shadow">
              <div className="font-medium">{p.title}</div>
              <div className="text-xs text-[var(--foreground)]/50 mt-1">
                {new Date(p.created_at).toLocaleDateString('ko-KR')} · 조회 {p.view_count} · ❤️ {p.like_count}
              </div>
            </Link>
          ))}
          {posts.length === 0 && <p className="text-sm text-[var(--foreground)]/60">아직 작성한 글이 없습니다.</p>}
        </div>
      </section>
    </div>
  )
}
