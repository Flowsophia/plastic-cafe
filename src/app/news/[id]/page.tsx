'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams } from 'next/navigation'

type Row = { id: string; title: string; title_ko?: string | null; summary?: string | null; published_on?: string; source_name?: string | null; source_url?: string | null; country?: string | null; topic?: string | null; audience?: string | null }

const neighbors: Record<string, string[]> = {
  미국: ['중국', '멕시코', '한국', '독일'],
  독일: ['프랑스', '이탈리아', '폴란드', '미국'],
  일본: ['한국', '중국', '대만', '미국'],
  한국: ['중국', '일본', '미국', '베트남'],
  중국: ['한국', '일본', '대만', '베트남'],
  사우디아라비아: ['중국', '인도', '한국', '미국'],
  벨기에: ['독일', '프랑스', '미국', '중국'],
  프랑스: ['독일', '이탈리아', '벨기에', '중국'],
  이탈리아: ['독일', '프랑스', '튀르키예', '미국'],
  대만: ['중국', '한국', '일본', '미국'],
  베트남: ['중국', '한국', '일본', '태국'],
  인도: ['중국', '사우디아라비아', '한국', '미국'],
  인도네시아: ['중국', '한국', '일본', '태국'],
  태국: ['중국', '일본', '베트남', '한국'],
  멕시코: ['미국', '중국', '한국', '독일'],
  튀르키예: ['독일', '이탈리아', '중국', '미국'],
  폴란드: ['독일', '프랑스', '중국', '한국'],
  브라질: ['미국', '중국', '독일', '한국'],
  이집트: ['사우디아라비아', '중국', '이탈리아', '미국'],
  방글라데시: ['중국', '인도', '한국', '미국'],
}

function memo(row: Row, around: Row[]) {
  const title = row.title_ko || row.title
  const country = row.country || '해당 국가'
  const topic = row.topic || '시장'
  const near = neighbors[country] || ['한국', '중국', '미국', '독일']
  const heard = around.filter((item) => near.includes(item.country || '')).slice(0, 4)
  const heardText = heard.length
    ? heard.map((item) => `${item.country}의 ${item.topic}에서는 「${item.title_ko || item.title}」가 함께 보여, 한 나라의 가격이 옆 나라의 주문과 재고로 이어지고 있습니다.`).join(' ')
    : `${near.join(', ')}의 같은 분야 제목이 아직 부족합니다. 이 경우에는 그 나라 기사만으로 단정하지 않고, 원료 가격과 주문 취소, 운임 변화를 다음 기록과 비교해야 합니다.`

  return [
    { h: '배경', body: `${country}의 ${topic} 칸에 올라온 제목은 「${title}」입니다. 이 글은 ${row.source_name || '원문 매체'}의 기사를 3000자로 번역한 것이 아닙니다. 제목이 가리키는 사실과, 그 나라가 플라스틱 공급망에서 맡는 위치를 Plastic Cafe가 관리자 검토용으로 정리한 메모입니다. ${country}는 원료나 설비, 가공, 소비 가운데 하나 이상에서 가격을 좌우합니다. ${topic}은 그 가격이 필름, 포장, 부품, 전기요금, 투자로 퍼지는 길목입니다. 따라서 제목 하나만 보고 결론을 내리지 않고, 누가 공급하고 누가 사며 어느 나라가 대체 물량을 받는지를 함께 봐야 합니다.` },
    { h: '원인', body: `직접 원인은 제목에 있습니다. 「${title}」는 ${country}의 ${topic}에서 가격, 공급, 규제, 투자 중 무엇이 흔들렸는지를 보여 줍니다. 수지와 필름은 원유, 나프타, 전력, 운임이 먼저 움직이고, 그다음 공장 가동과 재고가 따라옵니다. 전쟁이나 점검, 규제, 대형 증설은 같은 뉴스가 며칠 뒤 다른 나라의 가격 제목으로 다시 나타나는 경우가 많습니다. 반대로 수요 부진은 가격을 눌러도 설비 폐쇄와 구조조정으로 이어질 수 있습니다. 이 메모는 기사 문장을 다시 쓰지 않으므로, 수치와 회사명은 반드시 원문에서 확인해야 합니다.` },
    { h: '한국의 대응 방향', body: `한국의 대응은 정부 발표가 아니라, 플라스틱을 사고 가공하는 입장에서의 검토입니다. ${topic}이 원료나 시장이면 한국 가공사는 계약 단가와 재고 주수를 먼저 확인하고, 급등한 물량은 대체 등급과 출하 시기를 나눠야 합니다. 필름과 연포장이면 수출 단가에 원료 변동 조항이 있는지를 보고, 없으면 다음 수주부터 반영해야 합니다. 전자소재, 광학소재, 메디칼, 자동차, 건축은 인증과 납기 때문에 가격만으로 공급선을 바꾸기 어렵습니다. 전력요금과 투자는 국내 공장의 가동시간과 신규 설비 결정을 늦출 수 있습니다. 오늘 제목을 이유로 바로 감산하기보다, 같은 나라의 다음 기록 두세 건이 같은 방향을 가리키는지 본 뒤에 구매와 판매 조건을 조정하는 편이 안전합니다.` },
    { h: '돈의 흐름', body: `돈은 원료 생산자에서 가공사, 브랜드, 최종 소비자 순서로 움직이다가, 가격이 급하면 중간에서 막힙니다. ${country}의 ${topic} 비용이 오르면 먼저 스팟 구매와 운임이 늘고, 계약 가격은 한 박자 늦게 반영됩니다. 가공사의 마진은 판매가 인상이 원료 인상보다 느릴 때 줄어듭니다. 반대로 수요가 약하면 재고가 자금으로 묶이고, 낮은 가격의 수입품이 국내 주문을 가져갑니다. 투자 뉴스는 오늘의 지출이 아니라 1~3년 뒤 공급 증가를 의미하므로, 지금 가격이 비싸다고 바로 증설 뉴스와 같은 방향으로 보면 안 됩니다. 숫자, 회사의 실적, 관세는 이 메모에 옮겨 적지 않았고 원문 링크로 확인합니다.` },
    { h: '주변국의 신호', body: `${country}와 바로 연결해 볼 나라는 ${near.join(', ')}입니다. ${heardText} 주변국이 같은 방향으로 말하면 그 나라만의 일시적 소동보다 공급망 전체의 움직임일 가능성이 큽니다. 한 나라만 다르면 규제, 전력, 환율, 현지 설비 고장을 따로 봐야 합니다. 삭제하기 전까지 이 기록은 남아 있으므로, 내일의 새 제목과 오늘의 제목을 같은 칸에서 비교하면 됩니다.` },
  ]
}

export default function NewsDetailPage() {
  const params = useParams()
  const id = params.id as string
  const [row, setRow] = useState<Row | null>(null)
  const [around, setAround] = useState<Row[]>([])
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
      setRow(news as Row)
      if (!news) return
      const { data: more } = await supabase.from('news_digests').select('id, title, title_ko, country, topic, published_on').eq('country', news.country).neq('id', id).order('published_on', { ascending: false }).limit(80)
      setAround((more || []) as Row[])
    })
  }, [id])

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8"><p>관리자 또는 전문가만 볼 수 있습니다.</p></div>
  if (!row) return <p className="text-center py-10">이 글을 볼 수 없습니다.</p>

  const pool = [...around, row].filter((item) => item.topic === row.topic).sort((a, b) => (b.published_on || '').localeCompare(a.published_on || ''))
  const index = pool.findIndex((item) => item.id === row.id)
  const newer = index > 0 ? pool[index - 1] : null
  const older = index >= 0 && index < pool.length - 1 ? pool[index + 1] : null
  const others = around.filter((item, itemIndex) => item.topic !== row.topic && around.findIndex((candidate) => candidate.topic === item.topic) === itemIndex).slice(0, 6)
  const sections = memo(row, around)
  const link = 'block rounded-xl px-3 py-2 text-sm border border-[var(--border)] bg-white hover:border-[var(--accent)]'

  return (
    <div className="max-w-5xl mx-auto grid gap-4 md:grid-cols-[220px_1fr]">
      <aside className="md:sticky md:top-24 h-fit rounded-2xl border border-[var(--border)] bg-white/85 p-4 shadow-sm">
        <p className="text-lg font-medium tracking-tight">
          <span style={{ color: '#4285F4' }}>P</span>
          <span style={{ color: '#EA4335' }}>l</span>
          <span style={{ color: '#FBBC05' }}>a</span>
          <span style={{ color: '#4285F4' }}>s</span>
          <span style={{ color: '#34A853' }}>t</span>
          <span style={{ color: '#EA4335' }}>i</span>
          <span style={{ color: '#4285F4' }}>c</span>
        </p>
        <p className="mt-1 text-xs text-[var(--foreground)]/50">{row.country} · {row.topic}</p>
        <nav className="mt-4 space-y-2">
          <a href="/news" className="block rounded-xl px-3 py-2 text-sm text-white" style={{ background: '#8a5a32' }}>뉴스 표로 돌아가기</a>
          <a href="/" className={link}>첫 화면</a>
          {newer && <a href={'/news/' + newer.id} className={link}>최근 뉴스로</a>}
          {older && <a href={'/news/' + older.id} className={link}>이전 뉴스로</a>}
        </nav>
        {others.length > 0 && (
          <div className="mt-4 border-t border-[var(--border)] pt-3">
            <p className="text-xs text-[var(--foreground)]/50 mb-2">이 나라의 다른 분야</p>
            {others.map((item) => (
              <a key={item.id} href={'/news/' + item.id} className="block py-1 text-sm hover:text-[var(--accent)]">{item.topic}</a>
            ))}
          </div>
        )}
      </aside>

      <article className="card p-6">
        <h1 className="text-2xl font-bold">{row.title_ko || row.title}</h1>
        <p className="text-sm mt-2">출처: {row.source_name || '원문 매체'} ({row.published_on}) · {row.country || '나라 미정'} · {row.topic || '분야 미정'}</p>
        <p className="mt-4 text-sm text-[var(--foreground)]/70">이 페이지는 원문 기사를 3000자로 번역하거나 전문을 옮긴 글이 아닙니다. 제목과 나라, 분야를 보고 Plastic Cafe가 정리한 검토 메모이며, 사실의 수치와 문장은 원문에서 확인해야 합니다.</p>
        {sections.map((section) => (
          <section key={section.h} className="mt-6">
            <h2 className="text-lg font-semibold">{section.h}</h2>
            <p className="mt-2 leading-8 whitespace-pre-wrap">{section.body}</p>
          </section>
        ))}
        {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-block mt-6 text-sm text-[var(--accent)]">원문 기사 보기</a>}
        <p className="mt-6 text-xs text-[var(--foreground)]/60">수정·삭제를 원하시면 asiafield@msn.com 으로 연락해 주세요.</p>
      </article>
    </div>
  )
}
