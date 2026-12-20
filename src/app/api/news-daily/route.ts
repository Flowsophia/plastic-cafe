import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const countries = [
  ['미국', 'United States'],
  ['독일', 'Germany'],
  ['일본', 'Japan'],
  ['한국', 'Korea'],
  ['중국', 'China'],
  ['사우디아라비아', 'Saudi Arabia'],
  ['벨기에', 'Belgium'],
  ['프랑스', 'France'],
  ['이탈리아', 'Italy'],
  ['대만', 'Taiwan'],
  ['베트남', 'Vietnam'],
  ['인도', 'India'],
  ['인도네시아', 'Indonesia'],
  ['태국', 'Thailand'],
  ['멕시코', 'Mexico'],
  ['튀르키예', 'Turkey'],
  ['폴란드', 'Poland'],
  ['브라질', 'Brazil'],
  ['이집트', 'Egypt'],
  ['방글라데시', 'Bangladesh'],
] as const

const topics: [string, string, string][] = [
  ['원료', 'plastic resin polyethylene polypropylene', 'resin'],
  ['시장', 'plastic market price', 'market'],
  ['필름', 'plastic film', 'film'],
  ['연포장', 'flexible packaging', 'packaging'],
  ['전자소재', 'plastic electronic material', 'electronics'],
  ['메디칼', 'medical plastic', 'medical'],
  ['광학소재', 'optical film plastic', 'optical'],
  ['에너지', 'plastic battery energy', 'energy'],
  ['자동차', 'automotive plastic', 'automotive'],
  ['건축', 'construction plastic', 'construction'],
  ['전기요금', 'industrial electricity price', 'electricity'],
  ['투자', 'plastic plant investment', 'investment'],
]

const extra: Record<string, string> = {
  '중국|원료': 'China Sinopec polyethylene polypropylene',
  '중국|시장': 'China plastics industry market',
  '중국|필름': 'China BOPP BOPET film',
  '중국|연포장': 'China flexible packaging',
  '중국|전자소재': 'China electronic materials',
  '중국|메디칼': 'China medical plastic',
  '중국|광학소재': 'China optical film display',
  '중국|에너지': 'China battery solar plastic',
  '중국|자동차': 'China automotive plastic',
  '중국|건축': 'China plastic pipe construction',
  '중국|전기요금': 'China industrial power price',
  '중국|투자': 'China chemical plant investment',
  '사우디아라비아|원료': 'Saudi SABIC petrochemical polymer',
  '사우디아라비아|시장': 'Saudi petrochemical market',
  '사우디아라비아|투자': 'Saudi Arabia petrochemical investment',
  '사우디아라비아|에너지': 'Saudi industrial energy petrochemical',
  '프랑스|광학소재': 'France optical film display',
  '프랑스|에너지': 'France industrial energy plastics',
  '이탈리아|필름': 'Italy plastic film',
  '이탈리아|연포장': 'Italy flexible packaging machinery',
  '이탈리아|자동차': 'Italy automotive plastic',
  '대만|필름': 'Taiwan plastic film',
  '대만|광학소재': 'Taiwan optical film polarizer',
  '대만|전자소재': 'Taiwan electronic materials',
}

function clean(value: string) {
  return value.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, '').trim()
}

function articles(xml: string) {
  const chunks = xml.includes('<item>') ? xml.split('<item>').slice(1) : xml.split('<entry>').slice(1)
  return chunks.map((block) => {
    const title = clean((block.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1] || '')
    const href = (block.match(/<link[^>]*href="([^"]+)"/i) || [])[1]
    const text = (block.match(/<link>([\s\S]*?)<\/link>/i) || [])[1]
    const guid = (block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/i) || [])[1]
    const url = clean(href || text || guid || '')
    const source = title.split(' - ').pop()?.trim() || '뉴스'
    return { title, url, source }
  }).filter((item) => item.title && item.url.startsWith('http'))
}

async function search(query: string) {
  try {
    const res = await fetch('https://news.google.com/rss/search?q=' + encodeURIComponent(query) + '&hl=en-US&gl=US&ceid=US:en', { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(8000) })
    if (!res.ok) return []
    return articles(await res.text()).slice(0, 10)
  } catch {
    return []
  }
}

async function toKorean(text: string) {
  try {
    const res = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&q=' + encodeURIComponent(text), { signal: AbortSignal.timeout(8000) })
    const data = await res.json()
    return data?.[0]?.map((part: string[]) => part[0]).join('') || text
  } catch {
    return text
  }
}

export async function GET(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NextResponse.json({ added: 0, note: '연결 정보가 없습니다.' })

  const part = Number(request.nextUrl.searchParams.get('part') || '0')
  const chosen = countries.slice(part * 2, part * 2 + 2)
  const found: { title: string; url: string; source: string; country: string; topic: string; related: boolean }[] = []

  for (const [country, english] of chosen) {
    for (const [topic, words, short] of topics) {
      const direct = await search(extra[country + '|' + topic] || (english + ' ' + words))
      let rows = direct.map((item) => ({ ...item, country, topic, related: false }))
      if (rows.length < 10) {
        const more = await search(english + ' ' + short + ' plastic')
        rows = [...rows, ...more.map((item) => ({ ...item, country, topic, related: false }))]
      }
      if (rows.length < 10) {
        const world = await search(short + ' plastic global market outlook')
        rows = [...rows, ...world.map((item) => ({ ...item, country, topic, related: true }))]
      }
      const unique = [...new Map(rows.map((item) => [item.url, item])).values()].slice(0, 10)
      found.push(...unique)
    }
  }

  if (found.length === 0) return NextResponse.json({ added: 0, part, countries: chosen.map(([name]) => name) })

  const korean: string[] = []
  for (let index = 0; index < found.length; index += 30) {
    const chunk = found.slice(index, index + 30)
    korean.push(...(await toKorean(chunk.map((item) => item.title).join('\n'))).split('\n'))
  }

  const items = found.map((item, index) => ({
    title: item.title.slice(0, 180),
    title_ko: (korean[index] || item.title).slice(0, 180),
    source_name: item.source,
    source_url: item.url,
    country: item.country,
    topic: item.topic,
    summary: item.related
      ? `세계 동향 · ${item.country} ${item.topic}의 방향을 보기 위한 자료입니다. 그 나라 기사가 부족해 세계 뉴스로 보충했습니다.`
      : `${item.country} · ${item.topic}. 관리자 검토용 제목과 링크입니다. 기사 본문은 저장하지 않았습니다.`,
  }))

  const supabase = createClient(url, key)
  let added = 0
  for (let index = 0; index < items.length; index += 150) {
    const saved = await supabase.rpc('save_daily_news', { items: items.slice(index, index + 150) })
    added += saved.data || 0
  }
  return NextResponse.json({ added, part, found: found.length, countries: chosen.map(([name]) => name) })
}
