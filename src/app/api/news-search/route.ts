import { NextRequest, NextResponse } from 'next/server'

const dict: [string, string][] = [
  ['생분해성', 'biodegradable'],
  ['생분해', 'biodegradable'],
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
  ['분해', 'degradation'],
]

type Hit = { title: string; url: string; source: string; score: number }

function clean(value: string) {
  return value.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, '').trim()
}

async function toEnglish(q: string) {
  if (!/[가-힣]/.test(q)) return q
  try {
    const res = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=en&dt=t&q=' + encodeURIComponent(q), { signal: AbortSignal.timeout(8000) })
    const data = await res.json()
    const text = data?.[0]?.map((part: string[]) => part[0]).join(' ')
    if (text && /[a-z]/i.test(text)) return text.trim()
  } catch {
    // 번역이 막히면 용어집으로 바꿉니다.
  }
  let text = q
  for (const [ko, en] of dict) text = text.replaceAll(ko, ' ' + en + ' ')
  return text.replace(/[가-힣]/g, ' ').replace(/\s+/g, ' ').trim()
}

function fromRss(xml: string, source: string, keys: string[]) {
  return xml.split('<item>').slice(1, 25).flatMap((block) => {
    const title = clean((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '')
    const url = clean((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '')
    if (!title || !url.startsWith('http')) return []
    const text = title.toLowerCase()
    const score = keys.reduce((sum, key) => sum + (text.includes(key) ? 3 : 0), 1)
    return [{ title, url, source, score }]
  })
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') || '').trim()
  if (q.length < 2) return NextResponse.json({ items: [], note: '검색어를 두 글자 이상 넣어 주세요.' })

  const english = await toEnglish(q)
  if (!english) return NextResponse.json({ items: [], note: '이 한글은 영문으로 바꾸지 못했습니다. 다른 말로 다시 검색하세요.' })

  const englishQuery = /plastic|polymer/i.test(english) ? english : english + ' plastic'
  const keys = englishQuery.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 3)
  const feeds = [
    ['한글 뉴스', `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' 플라스틱')}&hl=ko&gl=KR&ceid=KR:ko`],
    ['영문 뉴스', `https://news.google.com/rss/search?q=${encodeURIComponent(englishQuery)}&hl=en-US&gl=US&ceid=US:en`],
    ['Bing 뉴스', `https://www.bing.com/news/search?q=${encodeURIComponent(englishQuery)}&format=rss`],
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
      ? `한글 “${q}”과 영문 “${englishQuery}”로 함께 찾았습니다. 상위 ${items.length}개이며, 본문은 전재하지 않습니다.`
      : `한글과 영문 “${englishQuery}”로 찾았지만 지금 겹치는 기사가 없습니다.`,
  })
}
