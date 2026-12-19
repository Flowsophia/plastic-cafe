'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams } from 'next/navigation'

export default function NewsDetailPage() {
  const params = useParams()
  const id = params.id as string
  const [row, setRow] = useState<any>(null)
  const [allowed, setAllowed] = useState<boolean | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setAllowed(false)
      const { data: profile } = await supabase.from('profiles').select('approved, is_admin').eq('id', data.user.id).single()
      const ok = !!profile?.is_admin || !!profile?.approved
      setAllowed(ok)
      if (!ok) return
      const { data: news } = await supabase.from('news_digests').select('*').eq('id', id).single()
      setRow(news)
    })
  }, [id])

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8"><p>승인된 학생부터 볼 수 있습니다.</p></div>
  if (!row) return <p className="text-center py-10">글을 찾지 못했습니다.</p>

  return (
    <article className="card p-6 max-w-3xl mx-auto">
      <a href="/news" className="text-sm text-[var(--accent)]">목록</a>
      <p className="text-sm text-[var(--accent)] mt-3">{row.published_on} · {row.source_name}</p>
      <h1 className="text-2xl font-bold mt-1">{row.title}</h1>
      <p className="mt-4 leading-8">{row.summary}</p>
      <p className="mt-4 text-sm text-[var(--foreground)]/70">이 글은 원문을 그대로 옮긴 것이 아닙니다. Plastic Cafe가 핵심만 적은 코멘트입니다. 2000자로 원문을 다시 쓰지 않으며, 자세한 내용은 원문에서 확인하세요.</p>
      {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-block mt-3 text-sm text-[var(--accent)]">원문 보기</a>}
    </article>
  )
}
