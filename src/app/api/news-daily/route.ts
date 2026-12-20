import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

const countries = [
  ['미국', 'United States', 'help'],
  ['독일', 'Germany', 'help'],
  ['일본', 'Japan', 'help'],
  ['한국', 'Korea', 'help'],
  ['중국', 'China', 'help'],
  ['사우디아라비아', 'Saudi Arabia', 'help'],
  ['벨기에', 'Belgium', 'help'],
  ['프랑스', 'France', 'help'],
  ['이탈리아', 'Italy', 'help'],
  ['대만', 'Taiwan', 'help'],
  ['베트남', 'Vietnam', 'receive'],
  ['인도', 'India', 'receive'],
  ['인도네시아', 'Indonesia', 'receive'],
  ['태국', 'Thailand', 'receive'],
  ['멕시코', 'Mexico', 'receive'],
  ['튀르키예', 'Turkey', 'receive'],
  ['폴란드', 'Poland', 'receive'],
  ['브라질', 'Brazil', 'receive'],
  ['이집트', 'Egypt', 'receive'],
  ['방글라데시', 'Bangladesh', 'receive'],
] as const

const topics: [string, string[]][] = [
  ['원료', ['resin', 'polymer', 'polyethylene', 'polypropylene', 'feedstock', 'naphtha']],
  ['시장', ['market', 'price', 'demand', 'outlook']],
  ['필름', ['film', 'bopet', 'bopp', 'biax']],
  ['연포장', ['flexible packaging', 'pouch', 'packaging']],
  ['전자소재', ['electronic', 'semiconductor', 'pcb', 'display']],
  ['메디칼', ['medical', 'healthcare']],
  ['광학소재', ['optical', 'polarizer']],
  ['에너지', ['battery', 'solar', 'energy']],
  ['자동차', ['automotive', 'vehicle', 'car']],
  ['건축', ['construction', 'building', 'pipe']],
  ['전기요금', ['electricity', 'power cost', 'energy cost']],
  ['투자', ['investment', 'plant', 'capacity', 'acquisition']],
]

const blocked = ['plastics news', 'icis', 'chemical week', 's&p global']

function clean(value: string) {
  return value.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, '').trim()
}

function topicOf(title: string) {
  const text = title.toLowerCase()
  return topics.find(([, words]) => words.some((word) => text.includes(word)))?.[0] || '시장'
}

function seoulDayIndex() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number)
  const start = Date.UTC(parts[0], 0, 1)
  const now = Date.UTC(parts[0], parts[1] - 1, parts[2])
  return Math.floor((now - start) / 86400000)
}

async function toKorean(text: string) {
  const res = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&q=' + encodeURIComponent(text), { signal: AbortSignal.timeout(8000) })
  const data = await res.json()
  return data?.[0]?.map((part: string[]) => part[0]).join('') || text
}

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NextResponse.json({ added: 0, note: '연결 정보가 없습니다.' })

  const start = (seoulDayIndex() % 5) * 4
  const today = countries.slice(start, start + 4)
  const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 14
  const found: { title: string; url: string; source: string; country: string; topic: string }[] = []

  await Promise.all(today.map(async ([country, english]) => {
    try {
      const res = await fetch('https://news.google.com/rss/search?q=' + encodeURIComponent(english + ' plastic') + '&hl=en-US&gl=US&ceid=US:en', { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(8000) })
      if (!res.ok) return
      const xml = await res.text()
      let kept = 0
      for (const block of xml.split('<item>').slice(1, 20)) {
        if (kept >= 5) break
        const title = clean((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '')
        const link = clean((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '')
        const when = Date.parse(clean((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || ''))
        const source = title.split(' - ').pop()?.trim() || '뉴스'
        if (!title || !link.startsWith('http') || Number.isNaN(when) || when < cutoff) continue
        if (blocked.some((name) => source.toLowerCase().includes(name))) continue
        found.push({ title, url: link, source, country, topic: topicOf(title) })
        kept += 1
      }
    } catch {
      return
    }
  }))

  const unique = [...new Map(found.map((item) => [item.url, item])).values()]
  if (unique.length === 0) return NextResponse.json({ added: 0, countries: today.map(([name]) => name) })

  const korean = (await toKorean(unique.map((item) => item.title).join('\n'))).split('\n')
  const items = unique.map((item, index) => ({
    title: item.title.slice(0, 180),
    title_ko: (korean[index] || item.title).slice(0, 180),
    source_name: item.source,
    source_url: item.url,
    country: item.country,
    topic: item.topic,
    summary: `${item.country} · ${item.topic}. 관리자 검토용으로 제목과 링크만 보관합니다. 기사 본문은 번역하거나 저장하지 않았습니다.`,
  }))

  const supabase = createClient(url, key)
  const saved = await supabase.rpc('save_daily_news', { items })
  return NextResponse.json({ added: saved.data || 0, countries: today.map(([name]) => name) })
}
