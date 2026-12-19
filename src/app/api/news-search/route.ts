import { NextRequest, NextResponse } from 'next/server'

const dict: Record<string, string> = {
  폴리에틸렌: 'polyethylene',
  폴리프로필렌: 'polypropylene',
  재활용: 'recycling',
  연포장: 'flexible packaging',
  포장: 'packaging',
  코팅: 'coating',
  압출: 'extrusion',
  접착: 'adhesive',
  사출: 'injection',
  효소: 'enzyme',
  페트: 'pet',
  화재: 'fire',
  가격: 'price',
  라미: 'lamination',
}

const regions = [
  ['미국', 'en-US', 'US', 'en'],
  ['한국', 'ko', 'KR', 'ko'],
  ['일본', 'ja', 'JP', 'ja'],
  ['독일', 'de', 'DE', 'de'],
  ['프랑스', 'fr', 'FR', 'fr'],
  ['브라질', 'pt-BR', 'BR', 'pt-419'],
]

type Hit = { title: string; url: string; source: string; score: number }

function words(q: string) {
  const extra = Object.entries(dict).filter(([ko]) => q.includes(ko)).map(([, en]) => en)
  const text = (q + ' ' + extra.join(' ')).toLowerCase()
  return [...new Set(text.split(/[^a-z0-9가-힣]+/).filter((w) => w.length >= 3))]
}

function scoreOf(title: string, keys: string[]) {
  const text = title.toLowerCase()
  return keys.reduce((sum, key) => sum + (text.includes(key) ? 2 : 0), 0)
}

function titles(xml: string) {
  return xml.split('<item>').slice(1, 25).map((block) => {
    const title = (block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [])[1]?.replace(/<[^>]+>/g, '').trim()
    const url = (block.match(/<link>(?:<!\[CDATA\[)?(https?:\/\/[^\]<\s]+)/) || [])[1]?.trim()
    return title && url ? { title, url } : null
  }).filter(Boolean) as { title: string; url: string }[]
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') || '').trim().toLowerCase()
  const keys = words(q)
  if (!q || keys.length === 0) {
    return NextResponse.json({ items: [], note: '검색어를 두 글자 이상 넣어 주세요.' })
  }

  const query = encodeURIComponent(keys.join(' ') + ' plastic')
  const jobs: Promise<Hit[]>[] = regions.map(async ([country, hl, gl, ceid]) => {
    const res = await fetch(`https://news.google.com/rss/search?q=${query}&hl=${hl}&gl=${gl}&ceid=${gl}:${ceid}`, { headers: { 'User-Agent': 'Mozilla/5.0' } })
    if (!res.ok) return []
    return titles(await res.text()).map((item) => ({ ...item, source: `뉴스 · ${country}`, score: scoreOf(item.title, keys) }))
  })

  jobs.push((async () => {
    const res = await fetch(`https://api.openalex.org/works?search=${query}&per-page=15`, { headers: { 'User-Agent': 'PlasticCafe/1.0' } })
    if (!res.ok) return []
    const data = await res.json()
    return (data.results || []).map((work: { display_name?: string; id?: string; publication_year?: number }) => ({
      title: work.display_name || '',
      url: work.id || '',
      source: `논문 · ${work.publication_year || ''}`,
      score: scoreOf(work.display_name || '', keys) + 1,
    }))
  })())

  const groups = await Promise.all(jobs.map((job) => job.catch(() => [] as Hit[])))
  const seen = new Map<string, Hit>()
  for (const hit of groups.flat()) {
    if (!hit.title || hit.score < 2) continue
    const key = hit.title.toLowerCase().slice(0, 80)
    const prev = seen.get(key)
    if (!prev) seen.set(key, hit)
    else prev.score += 2
  }

  const items = [...seen.values()].sort((a, b) => b.score - a.score).slice(0, 20).map(({ title, url, source }) => ({ title, url, source }))
  return NextResponse.json({
    items,
    note: items.length
      ? '여러 나라 뉴스와 세계 논문에서 검색어가 겹친 자료입니다. 상위 20개만 보여 주고, 본문은 전재하지 않습니다.'
      : '이 검색어와 겹치는 최신 자료가 지금 피드에는 없습니다. 아래 Google, Naver, Yahoo에서 이어서 보세요.',
  })
}
