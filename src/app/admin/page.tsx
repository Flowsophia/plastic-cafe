'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function AdminPage() {
  const [posts, setPosts] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single()

      if (!profile?.is_admin) {
        alert('관리자만 접근할 수 있습니다.')
        router.push('/')
        return
      }

      setIsAdmin(true)

      const { data: postData } = await supabase
        .from('posts')
        .select('id, title, created_at, user_id, view_count, like_count')
        .order('created_at', { ascending: false })
        .limit(100)

      const { data: userData } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })

      setPosts(postData || [])
      setUsers(userData || [])
      setLoading(false)
    }
    check()
  }, [])

  const deletePost = async (id: string) => {
    if (!confirm('이 글을 삭제하시겠습니까?')) return
    await supabase.from('posts').delete().eq('id', id)
    setPosts(posts.filter(p => p.id !== id))
  }

  const toggleAdmin = async (userId: string, current: boolean) => {
    await supabase.from('profiles').update({ is_admin: !current }).eq('id', userId)
    setUsers(users.map(u => u.id === userId ? { ...u, is_admin: !current } : u))
  }

  if (loading) return <p className="text-center py-10">확인 중...</p>
  if (!isAdmin) return null

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-bold">관리자 페이지</h1>

      <section>
        <h2 className="text-lg font-semibold mb-4">최근 게시글</h2>
        <div className="space-y-2">
          {posts.map((p) => (
            <div key={p.id} className="card p-4 flex justify-between items-center">
              <div>
                <div className="font-medium">{p.title}</div>
                <div className="text-xs text-[var(--foreground)]/50">
                  {new Date(p.created_at).toLocaleDateString('ko-KR')} · 조회 {p.view_count} · ❤️ {p.like_count}
                </div>
              </div>
              <button onClick={() => deletePost(p.id)} className="text-sm text-red-500">삭제</button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4">회원 목록</h2>
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className="card p-4 flex justify-between items-center">
              <div>
                <div className="font-medium">{u.nickname || '닉네임 없음'}</div>
                <div className="text-xs text-[var(--foreground)]/50">{u.id.slice(0, 8)}...</div>
              </div>
              <button
                onClick={() => toggleAdmin(u.id, u.is_admin)}
                className={`text-sm px-3 py-1 rounded ${u.is_admin ? 'bg-[var(--accent)] text-white' : 'border'}`}
              >
                {u.is_admin ? '관리자' : '일반'}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
