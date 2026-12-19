import { NextRequest, NextResponse } from 'next/server'

const dict: [string, string][] = [
  ['압출코팅', 'extrusion coating'],
  ['압출', 'extrusion'],
  ['코팅', 'coating'],
  ['폴리에틸렌', 'polyethylene'],
  ['폴리프로필렌', 'polypropylene'],
  ['재활용', 'recycling'],
  ['연포장', 'flexible packaging'],
  ['포장', 'packaging'],
  ['접착', 'adhesive'],
  ['라미', 'lamination'],
  ['사출', 'injection molding'],
  ['효소', 'enzyme'],
  ['페트', 'pet'],
]

type Hit = { title: string; url: string; source: string; score: number }

function clean(value: string) {
  return value.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, '').trim()
}

function englishQuery(q: string) {
  const mapped = dict.filter(([ko]) => q.includes(ko)).map(([, en]) => en)
  const latin = q.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 3)
  return [...new Set([...mapped, ...latin])].join(' ')
}

function keysOf(q: string) {
  return englishQuery(q).split(' ').filter((word) => word.length >= 3)
}

function fromRss(xml: string, source: string, keys: string[]) {
  return xml.split('<item>').slice(1, 40).flatMap((block) => {
    const title = clean((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '')
    const url = clean((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '')
    if (!title || !url.startsWith('http')) return []
    const text = title.toLowerCase()
    const score = keys.reduce((sum, key) => sum + (text.includes(key) ? 3 : 0), 0)
    return score > 0 ? [{ title, url, source, score }] : []
  })
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') || '').trim().toLowerCase()
  const english = englishQuery(q)
  const keys = keysOf(q)
  if (!english) return NextResponse.json({ items: [], note: '검색어를 두 글자 이상 넣어 주세요.' })

  const feeds = [
    ['Google 뉴스', `https://news.google.com/rss/search?q=${encodeURIComponent(english)}&hl=en-US&gl=US&ceid=US:en`],
    ['Google 뉴스 한국', `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=ko&gl=KR&ceid=KR:ko`],
    ['Bing 뉴스', `https://www.bing.com/news/search?q=${encodeURIComponent(english)}&format=rss`],
  ]

  const groups = await Promise.all(feeds.map(async ([source, url]) => {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(8000) })
      if (!res.ok) return []
      return fromRss(await res.text(), source, keys)
    } catch {
      return []
    }
  }))

  const seen = new Map<string, Hit>()
  for (const hit of groups.flat()) {
    const key = hit.title.toLowerCase().slice(0, 70)
    const prev = seen.get(key)
    if (!prev) seen.set(key, hit)
    else prev.score += 5
  }

  const items = [...seen.values()].sort((a, b) => b.score - a.score).slice(0, 20).map(({ title, url, source }) => ({ title, url, source }))
  return NextResponse.json({
    items,
    note: items.length
      ? `Google 뉴스와 Bing 뉴스에서 “${english}”와 겹친 제목 ${items.length}개입니다. 본문은 전재하지 않습니다.`
      : '지금 피드에서 겹치는 제목이 없습니다. 아래 Google, Naver, Yahoo에서 이어서 보세요.',
  })
}
