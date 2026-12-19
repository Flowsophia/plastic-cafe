import { NextRequest, NextResponse } from 'next/server'

const feeds = [
  ['Plastics Today', 'https://www.plasticstoday.com/rss.xml'],
  ['PETplanet', 'https://petpla.net/feed/'],
  ['Recycling Today', 'https://www.recyclingtoday.com/rss'],
]

const dict: Record<string, string> = {
  폴리에틸렌: 'polyethylene',
  폴리프로필렌: 'polypropylene',
  재활용: 'recycl',
  연포장: 'flexib',
  포장: 'packag',
  코팅: 'coat',
  접착: 'adhes',
  압출: 'extru',
  사출: 'inject',
  효소: 'enzyme',
  페트: 'pet',
  화재: 'fire',
  가격: 'price',
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') || '').toLowerCase()
  const keys = Object.entries(dict).filter(([ko]) => q.includes(ko)).map(([, en]) => en)
  if (/[a-z]{3,}/.test(q)) keys.push(q)
  const items: { title: string; url: string; source: string }[] = []

  for (const [source, feed] of feeds) {
    try {
      const res = await fetch(feed, { headers: { 'User-Agent': 'PlasticCafe/1.0' } })
      if (!res.ok) continue
      const xml = await res.text()
      for (const block of xml.split('<item>').slice(1, 20)) {
        const title = (block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [])[1]?.replace(/<[^>]+>/g, '').trim()
        const url = (block.match(/<link>(?:<!\[CDATA\[)?(https?:\/\/[^\]<\s]+)/) || [])[1]?.trim()
        if (!title || !url) continue
        if (keys.length && !keys.some((key) => title.toLowerCase().includes(key))) continue
        items.push({ title, url, source })
      }
    } catch {
      continue
    }
  }

  return NextResponse.json({
    items: items.slice(0, 8),
    note: keys.length
      ? '해외 매체의 최신 제목만 보여 줍니다. 본문은 전재하지 않습니다.'
      : '폴리에틸렌, 재활용, 포장처럼 플라스틱 용어로 검색하면 해외 제목을 찾습니다.',
  })
}
