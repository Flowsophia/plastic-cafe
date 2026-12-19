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
  ['고분자', 'polymer'],
  ['분해', 'degradation'],
  ['수지', 'resin'],
]

function plain(value: string) {
  return value.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim()
}

async function toEnglish(q: string) {
  if (!/[가-힣]/.test(q)) return q
  try {
    const res = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=en&dt=t&q=' + encodeURIComponent(q), { signal: AbortSignal.timeout(8000) })
    const data = await res.json()
    const text = data?.[0]?.map((part: string[]) => part[0]).join('')
    if (text) return text
  } catch {
    // 번역이 막히면 아래 용어집으로 바꿉니다.
  }
  let text = q
  for (const [ko, en] of dict) text = text.replaceAll(ko, ' ' + en + ' ')
  return text.replace(/\s+/g, ' ').trim()
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') || '').trim()
  const source = (request.nextUrl.searchParams.get('source') || '').trim()
  if (q.length < 1) return NextResponse.json({ items: [], note: '검색어를 넣어 주세요.' })

  const english = await toEnglish(q)
  const params = new URLSearchParams({
    query: english,
    rows: '8',
    select: 'title,author,issued,URL,container-title,abstract',
    sort: 'published',
    order: 'desc',
  })
  if (source && source !== 'Google Scholar') params.set('filter', 'container-title:' + source)

  const res = await fetch('https://api.crossref.org/works?' + params, {
    headers: { 'User-Agent': 'PlasticCafe/1.0 (mailto:asiafield@msn.com)' },
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) return NextResponse.json({ english, items: [], note: '논문 목록을 가져오지 못했습니다. 잠시 뒤 다시 검색하세요.' })

  const data = await res.json()
  const items = (data.message.items || []).flatMap((item: { title?: string[]; author?: { family?: string }[]; issued?: { 'date-parts'?: number[][] }; URL?: string; 'container-title'?: string[]; abstract?: string }) => {
    const journal = (item['container-title'] || [])[0] || ''
    if (source && source !== 'Google Scholar' && journal.toLowerCase() !== source.toLowerCase()) return []
    const abstract = plain(item.abstract || '')
    return [{
      title: (item.title || [])[0] || '',
      year: String(item.issued?.['date-parts']?.[0]?.[0] || ''),
      journal,
      authors: (item.author || []).slice(0, 3).map((person) => person.family).filter(Boolean).join(', '),
      abstract: abstract.length > 500 ? abstract.slice(0, 500) + '…' : abstract,
      url: item.URL || '',
    }]
  }).filter((item: { title: string }) => item.title)

  return NextResponse.json({
    english,
    items,
    note: items.length
      ? `한글은 영문 “${english}”으로 바꿔, ${source || '전체 학술지'}에서만 찾았습니다. 제목과 공개 초록만 보여 주고 논문 전문은 원문 링크에 있습니다.`
      : `영문 “${english}”으로 ${source || '전체'}에서 찾았지만 맞는 논문이 없습니다.`,
  })
}
