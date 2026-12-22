'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams } from 'next/navigation'
import { useI18n } from '@/lib/i18n'

type Row = { id: string; title: string; title_ko?: string | null; published_on?: string; source_name?: string | null; source_url?: string | null; country?: string | null; topic?: string | null; summary?: string | null }
type LinkItem = { title: string; note: string; url: string }

function book(query: string) { return 'https://www.google.com/search?tbm=bks&q=' + encodeURIComponent(query) }
function kindOf(title: string) {
  const text = title.toLowerCase()
  if (/미세|microplastic|gc-ms|gcms|ftir|atr-|분광|논문/.test(text)) return 'science'
  if (/어떻게|how |만들어|made|manufactur/.test(text)) return 'make'
  if (/재활용|recycl|폐기|waste/.test(text)) return 'recycle'
  if (/전력|electric|요금|power/.test(text)) return 'power'
  if (/투자|plant|증설|capacity/.test(text)) return 'invest'
  if (/규제|ban|directive|rule|법/.test(text)) return 'rule'
  if (/전쟁|분쟁|이란|중동|war|sanction|가격|비용|price|cost|상승/.test(text)) return 'price'
  return 'market'
}
function queryOf(title: string) { return encodeURIComponent(title.split(' - ')[0].slice(0, 90)) }

function references(kind: string) {
  if (kind === 'science') return { docs: [{ title: '유럽연합 플라스틱 규정', note: '실험 논문이 나중에 규정 문장으로 이어지는지 보는 공식 페이지입니다.', url: 'https://environment.ec.europa.eu/topics/plastics_en' }] as LinkItem[], books: [{ title: 'Plastic Waste and Recycling', note: '미세플라스틱과 재활용을 공장 가격과 분리해서 보는 책입니다.', url: book('Plastic Waste and Recycling Trevor Letcher') }] }
  if (kind === 'price') return { docs: [{ title: '미국 에너지정보청 유가', note: '수지 값의 출발점인 원유 가격의 과거 통계입니다.', url: 'https://www.eia.gov/petroleum/' }] as LinkItem[], books: [{ title: 'Duncan Seddon, Petrochemical Economics', note: '납사와 에탄이 수지 값으로 바뀌는 시간을 설명하는 책입니다.', url: book('Petrochemical Economics Duncan Seddon') }] }
  return { docs: [{ title: 'Plastics Europe', note: '포장, 자동차, 건설 중 어디에 수지가 쓰이는지 보는 업계 설명입니다.', url: 'https://plasticseurope.org/' }] as LinkItem[], books: [{ title: 'Strong, Plastics: Materials and Processing', note: '수지가 필름과 부품이 되는 순서입니다.', url: book('Strong Plastics Materials and Processing') }] }
}

export default function NewsDetailPage() {
  const { lang } = useI18n()
  const ko = lang !== 'en'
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
      const { data: more } = await supabase.from('news_digests').select('id, title, title_ko, country, topic, published_on, source_name').neq('id', id).order('published_on', { ascending: false }).limit(30)
      setAround((more || []) as Row[])
    })
  }, [id])


  if (allowed === null) return <p className="text-center py-10">{ko ? '확인 중...' : 'Loading...'}</p>
  if (!allowed) return <div className="card p-8"><p>{ko ? '관리자 또는 전문가만 볼 수 있습니다.' : 'Access is limited to administrators or experts.'}</p></div>
  if (!row) return <p className="text-center py-10">{ko ? '이 글을 볼 수 없습니다.' : 'This article is unavailable.'}</p>

  const getTitle = (item: Row) => {
    const text = ko ? (item.title_ko || item.title) : item.title
    const suffix = item.source_name ? ' - ' + item.source_name : ''
    return suffix && text.endsWith(suffix) ? text.slice(0, -suffix.length) : text
  }
  const title = getTitle(row)
  const kind = kindOf(row.title_ko || row.title)
  const q = queryOf(title)
  const pool = [...around.filter((item) => item.country === row.country), row].filter((item) => item.topic === row.topic).sort((a, b) => (b.published_on || '').localeCompare(a.published_on || ''))
  const index = pool.findIndex((item) => item.id === row.id)
  const newer = index > 0 ? pool[index - 1] : null
  const older = index >= 0 && index < pool.length - 1 ? pool[index + 1] : null
  const sameKind = around.filter((item) => kindOf(item.title_ko || item.title) === kind).slice(0, 4)
  const summary = row.summary?.trim() || ''
  // Only stored editorial notes are shown. Never create article-specific claims from a title.
  const collectedOnly = !summary || summary.includes('관리자 검토용 제목과 링크입니다. 기사 본문은 저장하지 않았습니다.') || summary.startsWith('세계 동향 ·')
  const context = summary.startsWith('세계 동향 ·')
  const noteMatchesLanguage = ko ? /[가-힣]/.test(summary) : !/[가-힣]/.test(summary)
  const hasNote = !collectedOnly && noteMatchesLanguage
  const more = references(kind)
  const pastLinks = [
    { title: ko ? '이 제목의 과거 기사' : 'Search earlier reports', url: 'https://news.google.com/search?hl=ko&gl=KR&ceid=KR:ko&q=' + q },
    { title: 'Reuters', url: 'https://www.reuters.com/site-search/?query=' + q },
  ]

  return (
    <div className="pc-news-detail">
      <nav className="pc-news-detail-toolbar" aria-label={ko ? '뉴스 탐색' : 'News navigation'}>
        <a href="/news">{ko ? '뉴스 목록' : 'News index'}</a>
        <a href="/">{ko ? '첫 화면' : 'Home'}</a>
        {newer && <a href={'/news/' + newer.id}>{ko ? '최근 글' : 'Newer'}</a>}
        {older && <a href={'/news/' + older.id}>{ko ? '이전 글' : 'Older'}</a>}
      </nav>
      <article className="pc-news-detail-article">
        <p className="text-sm font-semibold text-[#a24d36]">{context ? (ko ? '세계 동향 · 참고 자료' : 'Global context · reference') : (ko ? '산업 뉴스' : 'Industry news')} · {row.country || '—'} · {row.topic || '—'}</p>
        <h1 className="font-bold mt-3">{title}</h1>
        <p className="pc-meta">{row.source_name || (ko ? '출처 미상' : 'Unknown source')} · {row.published_on ? (ko ? '저장 날짜 ' : 'Stored date ') + row.published_on : (ko ? '날짜 미확인' : 'Date unverified')}</p>
        {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="pc-source">{ko ? '원문 기사 읽기' : 'Read original'}</a>}
        <h2>{ko ? '기사 해설' : 'Editorial note'}</h2>
        {hasNote ? <p className="pc-article-copy">{summary}</p> : <div className="pc-article-status">{collectedOnly ? (ko ? '현재 저장된 자료는 제목과 출처 링크입니다. 원문을 검토한 기사별 해설은 아직 작성되지 않았습니다.' : 'Only the headline and source link are stored. An article-specific editorial note has not yet been prepared.') : (ko ? '이 자료에는 한국어 해설이 아직 등록되지 않았습니다.' : 'An English editorial note has not yet been registered.')}</div>}
        <section>
          <h2>{ko ? '유사 제목 및 참고 기사' : 'Related headlines'}</h2>
          <p className="pc-meta">{ko ? '제목 키워드를 기준으로 연결된 자료이며, 동일한 사건임을 뜻하지 않습니다.' : 'Related by headline keywords; not necessarily the same event.'}</p>
          {sameKind.map((item) => <a key={item.id} href={'/news/' + item.id} className="pc-related-link">{item.published_on} · {item.country} · {getTitle(item)}</a>)}
          {sameKind.length === 0 && <p className="pc-meta">{ko ? '관련 자료가 없습니다.' : 'No related headlines.'}</p>}
        </section>
        <section>
          <h2>{ko ? '자료 탐색' : 'Further reading'}</h2>
          <details><summary>{ko ? '과거 기사 검색' : 'Search earlier articles'}</summary><div className="flex flex-wrap gap-3 mt-3">{pastLinks.map((item) => <a key={item.title} href={item.url} target="_blank" rel="noreferrer" className="underline text-sm">{item.title}</a>)}</div></details>
          <details><summary>{ko ? '분야별 일반 참고 자료' : 'General background resources'}</summary><p className="mt-2">{ko ? '기사의 직접 근거가 아니라 별도 조사에 활용할 수 있는 자료입니다.' : 'General research resources, not direct evidence for this article.'}</p><div className="mt-3 space-y-3">{more.docs.map((item) => <a key={item.url} href={item.url} target="_blank" rel="noreferrer" className="block underline text-sm">{item.title}</a>)}</div></details>
          <details><summary>{ko ? '관련 도서 검색' : 'Book search'}</summary><div className="mt-3 space-y-3">{more.books.map((item) => <a key={item.title} href={item.url} target="_blank" rel="noreferrer" className="block underline text-sm">{item.title}</a>)}</div></details>
        </section>
        <p className="pc-meta">{ko ? '수정·삭제 문의: asiafield@msn.com' : 'Corrections or removal requests: asiafield@msn.com'}</p>
      </article>
    </div>
  )
}
