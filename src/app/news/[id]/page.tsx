'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams } from 'next/navigation'
import { useI18n } from '@/lib/i18n'
import { editorialFromNote, safeSource } from '@/lib/news-editorial'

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
  const {sections, collected: collectedOnly, context} = editorialFromNote(row.summary)
  const source = safeSource(row.source_url)
  const sectionsToShow = [
    {key:'analysis', title:ko?'1. 기사 해설':'1. Detailed analysis', text:sections.analysis, missing:ko?'원문 검토 후 상세 해설을 등록합니다.':'Detailed analysis pending source review.'},
    {key:'background', title:ko?'2. 배경':'2. Background', text:sections.background, missing:ko?'산업 구조와 이전 동향에 관한 검증 자료가 아직 없습니다.':'Verified industry background is unavailable.'},
    {key:'causes', title:ko?'3. 원인':'3. Causes', text:sections.causes, missing:ko?'확인된 원인과 추정 원인을 분리해 검토해야 합니다.':'Confirmed causes and hypotheses require review.'},
    {key:'outlook', title:ko?'4. 이후 예상되는 가능성':'4. Outlook', text:sections.outlook, missing:ko?'향후 전망은 근거와 전제 조건을 확인한 뒤 작성합니다.':'Outlook requires evidence and explicit assumptions.'},
    {key:'related', title:ko?'5. 관련 분야':'5. Related fields', text:sections.related, missing:row.topic ? (ko?'수집 분류: ':'Collection category: ')+row.topic : (ko?'분야 미확인':'Category unverified')},
  ]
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
        {source && <a href={source} target="_blank" rel="noreferrer" className="pc-source">{ko ? '원문 기사 읽기' : 'Read original'}</a>}
        <section className="pc-editorial-summary">
          <h2>{ko?'핵심 요약':'Key summary'}</h2>
          {sections.summary ? <p className="pc-article-copy">{sections.summary}</p> : <p className="pc-article-status">{ko?'검증된 요약이 아직 없습니다. 원문 링크에서 내용을 확인해 주세요.':'No verified summary is available. Read the original source.'}</p>}
          {!collectedOnly && <p className="pc-meta">{ko?'기존 작성자가 남긴 메모입니다. 별도의 전문가 검증 여부는 확인되지 않았습니다.':'Existing author note; independent expert review has not been verified.'}</p>}
        </section>
        <nav className="pc-editorial-nav" aria-label={ko?'기사 해설 목차':'Article sections'}>{[...sectionsToShow,{key:'books',title:ko?'6. 참고·추천 도서':'6. Reading'}].map(x=><a key={x.key} href={'#'+x.key}>{x.title}</a>)}</nav>
        {sectionsToShow.map(item=><section key={item.key} id={item.key} className="pc-editorial-section">
          <h2>{item.title}</h2>
          {item.text ? <p className="pc-article-copy">{item.text}</p> : <p className="pc-article-status">{item.missing}</p>}
          {item.key==='outlook'&&item.text&&<p className="pc-meta">{ko?'전망은 확정된 사실이 아니며 상황에 따라 달라질 수 있습니다.':'Outlook is conditional, not established fact.'}</p>}
        </section>)}
        <section id="books" className="pc-editorial-section">
          <h2>{ko?'6. 참고·추천 도서':'6. References and recommended books'}</h2>
          {sections.books && <p className="pc-article-copy">{sections.books}</p>}
          <p className="pc-meta">{ko?'아래는 제목의 분야를 바탕으로 연결한 일반 학습 자료입니다. 해당 기사의 직접 근거 또는 검증된 개별 추천은 아닙니다.':'General reading by headline topic, not direct article evidence or a verified individual recommendation.'}</p>
          {more.books.map(item=><a className="pc-related-link" key={item.url} href={item.url} target="_blank" rel="noreferrer">{item.title}<span className="block pc-meta">{ko?item.note:''}</span></a>)}
        </section>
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
        </section>
        <p className="pc-meta">{ko ? '수정·삭제 문의: asiafield@msn.com' : 'Corrections or removal requests: asiafield@msn.com'}</p>
      </article>
    </div>
  )
}
