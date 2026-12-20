import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

const feeds = [
  'https://news.google.com/rss/search?q=plastic+recycling&hl=en-US&gl=US&ceid=US:en',
  'https://news.google.com/rss/search?q=biodegradable+plastic&hl=en-US&gl=US&ceid=US:en',
  'https://news.google.com/rss/search?q=flexible+packaging+plastic&hl=en-US&gl=US&ceid=US:en',
]

const blocked = ['plastics news', 'icis', 'chemical week', 's&p global']

function clean(value: string) {
  return value.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, '').trim()
}

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NextResponse.json({ added: 0, note: '연결 정보가 없습니다.' })
  const supabase = createClient(url, key)
  const cutoff = Date.now() - 1000 * 60 * 60 * 36
  const found: { title: string; url: string; source: string }[] = []

  await Promise.all(feeds.map(async (feed) => {
    try {
      const res = await fetch(feed, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(8000) })
      if (!res.ok) return
      const xml = await res.text()
      for (const block of xml.split('<item>').slice(1, 12)) {
        const title = clean((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '')
        const link = clean((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '')
        const when = Date.parse(clean((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || ''))
        const source = title.split(' - ').pop()?.trim() || '뉴스'
        if (!title || !link.startsWith('http') || Number.isNaN(when) || when < cutoff) continue
        if (blocked.some((name) => source.toLowerCase().includes(name))) continue
        found.push({ title, url: link, source })
      }
    } catch {
      return
    }
  }))

  const unique = [...new Map(found.map((item) => [item.title.toLowerCase().slice(0, 70), item])).values()].slice(0, 10)
  let added = 0
  if (unique.length > 0) {
    const items = unique.map((item) => ({
      title: item.title.slice(0, 180),
      source_name: item.source,
      source_url: item.url,
      summary: `플라스틱 업계 보도입니다. 누가, 무엇을 발표했는지는 원문에서 확인합니다. 원문 제목: ${item.title} 전문과 번역은 담지 않았습니다. 출처: ${item.source}`,
    }))
    const saved = await supabase.rpc('save_daily_news', { items })
    added = saved.data || 0
  }

  const pending = await supabase.rpc('news_to_check')
  const live: string[] = []
  const removed: string[] = []
  await Promise.all(((pending.data || []) as { id: string; source_url: string }[]).map(async (row) => {
    try {
      const res = await fetch(row.source_url, { method: 'GET', redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(5000) })
      if (res.status === 404 || res.status === 410) removed.push(row.id)
      else if (res.ok) live.push(row.id)
    } catch {
      return
    }
  }))
  if (live.length || removed.length) await supabase.rpc('mark_news_checked', { live_ids: live, removed_ids: removed })

  return NextResponse.json({ added, checked: live.length + removed.length, removed: removed.length })
}
