import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

const feeds = [
  'https://news.google.com/rss/search?q=plastic+recycling&hl=en-US&gl=US&ceid=US:en',
  'https://news.google.com/rss/search?q=biodegradable+plastic&hl=en-US&gl=US&ceid=US:en',
  'https://news.google.com/rss/search?q=flexible+packaging+plastic&hl=en-US&gl=US&ceid=US:en',
]

function clean(value: string) {
  return value.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, '').trim()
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

  const cutoff = Date.now() - 1000 * 60 * 60 * 36
  const found: { title: string; url: string; source: string }[] = []

  for (const feed of feeds) {
    try {
      const res = await fetch(feed, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(8000) })
      if (!res.ok) continue
      const xml = await res.text()
      for (const block of xml.split('<item>').slice(1, 12)) {
        const title = clean((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '')
        const link = clean((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '')
        const when = Date.parse(clean((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || ''))
        if (!title || !link.startsWith('http') || Number.isNaN(when) || when < cutoff) continue
        const source = title.split(' - ').pop()?.trim() || '뉴스'
        found.push({ title, url: link, source })
      }
    } catch {
      continue
    }
  }

  const unique = [...new Map(found.map((item) => [item.title.toLowerCase().slice(0, 70), item])).values()].slice(0, 10)
  if (unique.length === 0) return NextResponse.json({ added: 0, note: '오늘 새로 들어온 뉴스가 없습니다.' })

  const korean = (await toKorean(unique.map((item) => item.title).join('\n'))).split('\n')
  const items = unique.map((item, index) => ({
    title: (korean[index] || item.title).slice(0, 180),
    source_name: item.source,
    source_url: item.url,
    summary: `한글 제목으로 옮겼습니다. 원문 제목: ${item.title} 기사 본문은 옮기지 않았으며, 출처는 ${item.source}입니다.`,
  }))

  const supabase = createClient(url, key)
  const { data, error } = await supabase.rpc('save_daily_news', { items })
  if (error) return NextResponse.json({ added: 0, note: error.message })
  return NextResponse.json({ added: data || 0 })
}
