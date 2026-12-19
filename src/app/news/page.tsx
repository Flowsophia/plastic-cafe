'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Digest = { id: string; title: string; summary: string; published_on: string; source_name: string | null; source_url: string | null }

export default function NewsPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [rows, setRows] = useState<Digest[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setAllowed(false)
      const { data: profile } = await supabase.from('profiles').select('approved, is_admin').eq('id', data.user.id).single()
      const ok = !!profile?.is_admin || !!profile?.approved
      setAllowed(ok)
      if (!ok) return
      const { data: news } = await supabase.from('news_digests').select('id, title, summary, published_on, source_name, source_url').order('published_on', { ascending: false })
      setRows(news || [])
    })
  }, [])

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8 max-w-xl mx-auto"><h1 className="text-2xl font-bold mb-3">플라스틱 뉴스</h1><p>승인된 학생부터 볼 수 있습니다.</p></div>

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">플라스틱 뉴스</h1>
      <p className="text-sm">매체별 최신 소식을 제목과 요약으로 올립니다. 원문 저작권은 각 매체에 있습니다.</p>
      {rows.map((row) => (
        <article key={row.id} className="card p-6">
          <p className="text-sm text-[var(--accent)]">{row.published_on} · {row.source_name}</p>
          <h2 className="text-xl font-semibold mt-1">{row.title}</h2>
          <p className="mt-3 leading-7">{row.summary}</p>
          {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-block mt-3 text-sm text-[var(--accent)]">원문 보기</a>}
        </article>
      ))}
    </div>
  )
}
