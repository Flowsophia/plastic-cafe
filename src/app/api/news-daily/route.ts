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

const topics: [string, string][] = [
  ['원료', 'plastic resin polyethylene polypropylene'],
  ['시장', 'plastic market price'],
  ['필름', 'plastic film'],
  ['연포장', 'flexible packaging'],
  ['전자소재', 'plastic electronic material'],
  ['메디칼', 'medical plastic'],
  ['광학소재', 'optical film plastic'],
  ['에너지', 'plastic battery energy'],
  ['자동차', 'automotive plastic'],
  ['건축', 'construction plastic'],
  ['전기요금', 'industrial electricity price'],
  ['투자', 'plastic plant investment'],
]

const blocked = ['plastics news', 'icis', 'chemical week', 's&p global']

function clean(value: string) {
  return value.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, '').trim()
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
  const found: { title: string; url: string; source: string; country: string; topic: string }[] = []

  for (let index = 0; index < chosen.length * topics.length; index += 6) {
    const jobs = []
    for (let step = index; step < Math.min(index + 6, chosen.length * topics.length); step += 1) {
      const [country, english] = chosen[Math.floor(step / topics.length)]
      const [topic, words] = topics[step % topics.length]
      jobs.push((async () => {
        try {
          const query = encodeURIComponent(english + ' ' + words)
          const res = await fetch('https://news.google.com/rss/search?q=' + query + '&hl=en-US&gl=US&ceid=US:en', { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(8000) })
          if (!res.ok) return
          const xml = await res.text()
          let kept = 0
          for (const block of xml.split('<item>').slice(1, 20)) {
            if (kept >= 10) break
            const title = clean((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '')
            const link = clean((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '')
            const source = title.split(' - ').pop()?.trim() || '뉴스'
            if (!title || !link.startsWith('http')) continue
            if (blocked.some((name) => source.toLowerCase().includes(name))) continue
            found.push({ title, url: link, source, country, topic })
            kept += 1
          }
        } catch {
          return
        }
      })())
    }
    await Promise.all(jobs)
  }

  const unique = [...new Map(found.map((item) => [item.url, item])).values()]
  if (unique.length === 0) return NextResponse.json({ added: 0, part, countries: chosen.map(([name]) => name) })

  const korean: string[] = []
  for (let index = 0; index < unique.length; index += 30) {
    const chunk = unique.slice(index, index + 30)
    korean.push(...(await toKorean(chunk.map((item) => item.title).join('\n'))).split('\n'))
  }

  const items = unique.map((item, index) => ({
    title: item.title.slice(0, 180),
    title_ko: (korean[index] || item.title).slice(0, 180),
    source_name: item.source,
    source_url: item.url,
    country: item.country,
    topic: item.topic,
    summary: `${item.country} · ${item.topic}. 관리자 검토용 제목과 링크입니다. 기사 본문은 저장하지 않았습니다.`,
  }))

  const supabase = createClient(url, key)
  let added = 0
  for (let index = 0; index < items.length; index += 150) {
    const saved = await supabase.rpc('save_daily_news', { items: items.slice(index, index + 150) })
    added += saved.data || 0
  }
  return NextResponse.json({ added, part, countries: chosen.map(([name]) => name) })
}
