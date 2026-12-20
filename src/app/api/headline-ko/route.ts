import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

async function translate(text: string, lang: 'ko' | 'en') {
  const korean = /[가-힣]/.test(text)
  if (lang === 'ko' && korean) return text
  if (lang === 'en' && !korean) return text
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=' + (lang === 'ko' ? 'en' : 'ko') + '&tl=' + lang + '&dt=t&q=' + encodeURIComponent(text)
  const data = await fetch(url).then((response) => response.json()).catch(() => null)
  const parts = data?.[0]
  if (!Array.isArray(parts)) return text
  return parts.map((part: [string]) => part[0]).join('') || text
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const lang = body.lang === 'en' ? 'en' : 'ko'
  const titles = Array.isArray(body.titles) ? body.titles.slice(0, 8) : []
  const translated = []
  for (const title of titles) translated.push(await translate(String(title || ''), lang))
  return NextResponse.json({ titles: translated })
}
