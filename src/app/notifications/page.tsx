'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([])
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

      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      setNotifications(data || [])
      setLoading(false)

      // 읽음 처리
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
    }
    load()
  }, [])

  if (loading) return <p className="text-center py-10">불러오는 중...</p>

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">알림</h1>
      <div className="space-y-2">
        {notifications.length === 0 && (
          <p className="text-center py-10 text-[var(--foreground)]/60">새 알림이 없습니다.</p>
        )}
        {notifications.map((n) => (
          <div key={n.id} className={`card p-4 ${!n.is_read ? 'border-[var(--accent)]' : ''}`}>
            <p>{n.message}</p>
            <div className="flex justify-between items-center mt-2">
              <span className="text-xs text-[var(--foreground)]/50">
                {new Date(n.created_at).toLocaleString('ko-KR')}
              </span>
              {n.post_id && (
                <Link href={`/posts/${n.post_id}`} className="text-sm text-[var(--accent)]">
                  글 보기
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
