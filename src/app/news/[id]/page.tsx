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
      const { data: profile } = await supabase.from('profiles').select('approved, is_admin, member_level').eq('id', data.user.id).single()
      const ok = !!profile?.is_admin || (!!profile?.approved && profile?.member_level === 'expert')
      setAllowed(ok)
      if (!ok) return
      const { data: news } = await supabase.from('news_digests').select('*').eq('id', id).single()
      setRow(news)
    })
  }, [id])

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8"><p>관리자 또는 전문가만 볼 수 있습니다.</p></div>
  if (!row) return <p className="text-center py-10">이 글을 볼 수 없습니다.</p>

  return (
    <article className="card p-6 max-w-3xl mx-auto">
      <a href="/news" className="text-sm text-[var(--accent)]">목록</a>
      <h1 className="text-2xl font-bold mt-3">{row.title}</h1>
      <p className="text-sm mt-2">출처: {row.source_name || '원문 매체'} ({row.published_on}) · {row.audience === 'expert' ? '전문가 뉴스' : '관리자 뉴스'}</p>
      {row.source_removed && (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm">
          {row.source_note || '원 게시자가 이 뉴스를 자신의 사이트에서 삭제했습니다. 아래에 남은 기록은 plastic.pe.kr에 계속 보관합니다.'}
        </p>
      )}
      <p className="mt-4 leading-8 whitespace-pre-wrap">{row.summary}</p>
      <p className="mt-4 text-sm text-[var(--foreground)]/70">본 게시물은 공개된 보도 사실의 핵심만 Plastic Cafe 관점에서 간략히 정리한 큐레이션 코멘트이며, 원문 기사의 전문이나 번역본을 포함하지 않습니다. {row.source_removed ? '원문은 게시자가 삭제했습니다.' : '상세 내용은 아래 원문 링크에서 확인하세요.'}</p>
      {row.source_url && !row.source_removed && (
        <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-block mt-3 text-sm text-[var(--accent)]">원문 기사 보기</a>
      )}
      <p className="mt-6 text-xs text-[var(--foreground)]/60">본 뉴스 큐레이션은 정보 공유 목적의 단순 사실 요약 및 링크 제공 서비스입니다. 게시물의 수정·삭제나 링크 제외를 원하시는 권리자께서는 asiafield@msn.com 으로 연락해 주시면 확인 후 신속히 조치하겠습니다.</p>
    </article>
  )
}
