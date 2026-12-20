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
      <p className="text-sm text-[var(--accent)] mt-3">출처: {row.source_name || '원문 매체'} ({row.published_on})</p>
      <h1 className="text-2xl font-bold mt-1">{row.title}</h1>
      {row.source_removed && (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm">
          {row.source_note || '원 게시자가 이 뉴스를 자신의 사이트에서 삭제했습니다. 아래에 남은 기록은 plastic.pe.kr에 계속 보관합니다.'}
        </p>
      )}
      <p className="mt-4 leading-8 whitespace-pre-wrap">{row.summary}</p>
      <p className="mt-4 text-sm text-[var(--foreground)]/70">본 게시물은 공개된 보도의 제목과 출처를 Plastic Cafe가 정리한 기록이며, 원문 기사의 전문이나 번역본을 포함하지 않습니다. {row.source_removed ? '원문은 게시자가 삭제했습니다.' : '상세 내용은 아래 원문 링크에서 확인하세요.'}</p>
      {row.source_url && !row.source_removed && (
        <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-block mt-3 text-sm text-[var(--accent)]">원문 기사 보기</a>
      )}
      <p className="mt-6 text-xs text-[var(--foreground)]/60">게시물의 수정·삭제나 링크 제외를 원하시면 asiafield@msn.com 으로 연락해 주세요.</p>
    </article>
  )
}
