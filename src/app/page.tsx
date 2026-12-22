'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/lib/i18n'

const noticesKo = ['자료를 보려면 로그인이 필요합니다.', '등급에 따라 열리는 자료가 다릅니다.']
const noticesEn = ['Log in to read the material.', 'What opens depends on your level.']
const fieldsKo = ['수지·소재', '성형·가공', '코팅·라미', '재활용', '금형·설비']
const fieldsEn = ['Resins', 'Processing', 'Coating and lamination', 'Recycling', 'Molds and equipment']
const calcKo = ['코어 치수', '수지·라미 두께', '코팅', '권취 길이와 지름']
const calcEn = ['Core size', 'Resin and laminate', 'Coating', 'Roll length and diameter']
type NewsRow = { id: string; title: string; title_ko?: string | null; audience?: string | null }
type Visit = { id: string; visited_at: string; ip: string | null; country_header: string | null; city: string | null; referrer: string | null; timezone: string | null }

function shownTitle(row: NewsRow, lang: string) {
  if (lang === 'en') return row.title
  if (row.title_ko && /[가-힣]/.test(row.title_ko)) return row.title_ko
  return row.title
}

function shiftOf(hour: number, lang: string) {
  if (hour >= 7 && hour < 15) {
    return lang === 'en'
      ? { name: 'Extrusion and film line', text: 'This is the usual hour for melting resin and drawing film. Thickness and width are set here before printing or coating.' }
      : { name: '압출·제막기', text: '수지를 녹여 필름을 뽑는 시간대입니다. 두께와 폭은 인쇄와 코팅보다 이 기계에서 먼저 정해집니다.' }
  }
  if (hour >= 15 && hour < 23) {
    return lang === 'en'
      ? { name: 'Coater, laminator, slitter', text: 'Layers are joined and the web is cut to ordered width. Adhesive thickness decides whether the roll can ship.' }
      : { name: '코팅·라미·슬리터', text: '층을 붙이고 주문 폭으로 자르는 시간대입니다. 접착제 두께가 출하 여부를 가릅니다.' }
  }
  return lang === 'en'
    ? { name: 'Curing and inspection', text: 'Coated film rests so the bond settles. Thickness and seal strength are checked before shipping.' }
    : { name: '숙성·검사', text: '코팅한 필름을 쉬게 해 접착을 안정시킵니다. 출하 전에 두께와 밀봉 강도를 확인합니다.' }
}

export default function Home() {
  const { t, lang } = useI18n()
  const [loggedIn, setLoggedIn] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [boards, setBoards] = useState<string[]>([])
  const [posts, setPosts] = useState<string[]>([])
  const [adminNews, setAdminNews] = useState<NewsRow[]>([])
  const [expertNews, setExpertNews] = useState<NewsRow[]>([])
  const [visits, setVisits] = useState<Visit[]>([])
  const [clock, setClock] = useState('')
  const [zone, setZone] = useState('')
  const [hour, setHour] = useState(12)

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      setZone(timeZone)
      setHour(now.getHours())
      setClock(new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone }).format(now))
    }
    tick()
    const timer = setInterval(tick, 30000)
    return () => clearInterval(timer)
  }, [lang])

  useEffect(() => {
    if (typeof window === 'undefined' || sessionStorage.getItem('pc-visit')) return
    sessionStorage.setItem('pc-visit', '1')
    fetch('/api/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: navigator.language,
        path: location.pathname,
        referrer: document.referrer,
      }),
    }).catch(() => {})
  }, [])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      const user = data.user
      setLoggedIn(!!user)
      const teaser = await supabase.rpc('home_teasers')
      if (teaser.data) {
        setBoards((teaser.data.boards || []).map((item: { name: string }) => item.name))
        setPosts((teaser.data.posts || []).map((item: { title: string }) => item.title))
      }
      if (!user) return
      const { data: profile } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
      const admin = !!profile?.is_admin
      setIsAdmin(admin)
      const { data: rows } = await supabase.from('news_digests').select('id, title, title_ko, audience, published_on').order('published_on', { ascending: false }).limit(40)
      const list = (rows || []) as NewsRow[]
      setAdminNews(list.filter((row) => row.audience !== 'expert').slice(0, 5))
      setExpertNews(list.filter((row) => row.audience === 'expert').slice(0, 5))
      if (admin) {
        const { data: seen } = await supabase.from('site_visits').select('id, visited_at, ip, country_header, city, referrer, timezone').order('visited_at', { ascending: false }).limit(12)
        setVisits((seen || []) as Visit[])
      }
    })
  }, [lang])

  const href = (path: string) => (loggedIn ? path : '/login')
  const ko = lang !== 'en'
  const machine = shiftOf(hour, lang)
  const topics = ko
    ? [
        ['수지', '폴리에틸렌과 폴리프로필렌은 납사로 만들거나 미국 에탄으로 만듭니다. 같은 이름이라도 밀봉 온도가 다르면 다른 원료입니다.'],
        ['필름', '두께, 폭, 연신 배율이 물성을 바꿉니다. 투명과 밀봉은 수지 이름만으로 정해지지 않습니다.'],
        ['코팅', '무용제, 용제, 압출 코팅은 건조 두께 계산이 다릅니다. 접착제 층도 최종 두께에 포함됩니다.'],
        ['재활용', '식품 포장과 산업용 필름에 넣을 수 있는 재생 원료는 다릅니다. 모은 양보다 다시 쓸 수 있는 품질이 먼저입니다.'],
      ]
    : [
        ['Resin', 'Polyethylene and polypropylene come from naphtha or from US ethane. The same name can still seal at a different temperature.'],
        ['Film', 'Thickness, width, and stretch change the sheet. Clarity and sealing are not decided by the resin name alone.'],
        ['Coating', 'Solvent-free, solvent, and extrusion coating do not share one dry-thickness calculation. Adhesive counts in the final gauge.'],
        ['Recycling', 'Food-contact film and industrial film cannot take the same recycled resin. Usable quality matters more than collected volume.'],
      ]

  return (
    <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
      <section className="grid gap-5 rounded-2xl bg-[#173a54] p-5 text-white shadow-sm sm:p-7 md:col-span-2 md:grid-cols-[1.35fr_1fr] md:items-center">
        <div className="min-w-0">
          <p className="mb-3 text-sm font-semibold tracking-wider text-[#b9d8eb]">Plastic Cafe</p>
          <h1 className="mb-4 text-2xl font-bold leading-tight sm:text-3xl">{ko ? '플라스틱을 이야기하는 자리' : 'A place to talk about plastics'}</h1>
          <p className="mb-6 leading-7 text-[#e3edf4]">{t.intro1}<br />{t.intro2}</p>
          <a href={href('/posts')} className="inline-block rounded-lg bg-white px-5 py-2.5 font-semibold text-[#173a54] transition hover:bg-[#e4eff7] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{loggedIn ? t.board : ko ? '로그인하고 보기' : 'Log in to read'}</a>
        </div>
        {/* Reserved visual area. No external or embedded image before reuse permission. */}
        <div className="flex min-h-28 items-end justify-end rounded-xl border border-[#7d9aae] bg-[#224963] p-3 sm:min-h-40">
          <span className="text-xs text-[#d6e5ef]">Pactive Korea</span>
        </div>
      </section>

      <section className="rounded-xl border border-[#d3e1eb] bg-[#edf4f8]/95 p-5 shadow-sm md:col-span-2 sm:p-6">
        <p className="text-xs font-medium tracking-widest text-[#315d7c]">{zone || 'LOCAL'}</p>
        <h2 className="text-2xl font-semibold mt-1">{clock || '--:--'}</h2>
        <p className="mt-1 text-sm text-[#435b6e]">{ko ? '브라우저가 알려 준 시각입니다. 이름과 메일은 알 수 없습니다.' : 'This is the time reported by the browser. Name and email are not known.'}</p>
        <div className="mt-4 rounded-lg border border-[#d9e4ec] bg-white p-4">
          <p className="text-sm font-medium text-[#315d7c]">{ko ? '이 시각의 설비' : 'The machine for this hour'}</p>
          <h3 className="text-xl font-semibold mt-1">{machine.name}</h3>
          <p className="mt-2 leading-7 text-sm">{machine.text}</p>
        </div>
        <p className="mt-3 text-xs text-[#435b6e]">{ko ? '들어온 경로, 나라, IP는 운영 기록으로만 남습니다.' : 'Path, country, and IP are kept only as an operating record.'}</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 md:col-span-2">
        {topics.map(([name, text]) => (
          <article key={name} className="rounded-xl border border-[#d9e4ec] bg-white/95 p-5 shadow-sm">
            <h2 className="border-l-4 border-[#23678d] pl-2 font-semibold text-[#173a54]">{name}</h2>
            <p className="mt-2 text-sm leading-7">{text}</p>
          </article>
        ))}
      </section>

      {isAdmin && (
        <section className="rounded-xl border border-[#d9e4ec] bg-white/95 p-5 shadow-sm md:col-span-2 sm:p-6">
          <h2 className="mb-3 border-l-4 border-[#23678d] pl-2 font-semibold text-[#173a54]">{ko ? '들어온 기록' : 'Visits'}</h2>
          {visits.length === 0 && <p className="text-sm">{ko ? '아직 없습니다. 시크릿 창으로 첫 화면을 한 번 열면 남습니다.' : 'None yet. Open the home page once in a private window.'}</p>}
          {visits.map((visit) => (
            <p key={visit.id} className="break-words border-b border-[#e1e9ef] py-2 text-sm">
              {new Date(visit.visited_at).toLocaleString(ko ? 'ko-KR' : 'en-GB')} · {visit.country_header || '-'} {visit.city || ''} · {visit.ip || '-'}
              <br />
              <span className="text-xs text-[#435b6e]">{visit.timezone || '-'} · {visit.referrer || (ko ? '주소 직접 입력' : 'direct')}</span>
            </p>
          ))}
        </section>
      )}

      <section className="min-w-0 rounded-xl border border-[#d9e4ec] bg-white/95 p-5 shadow-sm sm:p-6">
        <h2 className="mb-3 border-l-4 border-[#23678d] pl-2 font-semibold text-[#173a54]">{ko ? '알림' : 'Notices'}</h2>
        {(ko ? noticesKo : noticesEn).map((item) => <p key={item} className="text-sm mb-2">{item}</p>)}
      </section>

      <section className="min-w-0 rounded-xl border border-[#d9e4ec] bg-white/95 p-5 shadow-sm sm:p-6">
        <h2 className="mb-3 border-l-4 border-[#23678d] pl-2 font-semibold text-[#173a54]">{t.board}</h2>
        <div className="flex gap-2 mb-4 flex-wrap">{boards.map((name) => <span key={name} className="rounded-md border border-[#d9e4ec] bg-[#f4f8fa] px-3 py-1 text-sm text-[#31566f]">{name}</span>)}</div>
        {posts.map((title) => <a key={title} href={href('/posts')} className="block break-words border-b border-[#e1e9ef] py-2 text-sm hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[#23678d]">{title}</a>)}
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-4 rounded-xl border border-[#d9e4ec] bg-white/95 p-5 shadow-sm sm:p-6 md:col-span-2 md:grid-cols-2">
        <h2 className="border-l-4 border-[#23678d] pl-2 text-lg font-semibold text-[#173a54] md:col-span-2">{ko ? '뉴스' : 'News'}</h2>
        {!loggedIn && <p className="text-sm md:col-span-2">{ko ? '관리자 뉴스와 전문가 뉴스는 로그인 후 보입니다.' : 'Admin and expert news appear after login.'}</p>}
        {loggedIn && (
          <>
            <div className="min-w-0 rounded-lg border border-[#d9e4ec] bg-[#f8fafc] p-4">
              <h3 className="mb-2 font-semibold text-[#173a54]">{ko ? '관리자 뉴스' : 'Admin news'}</h3>
              {adminNews.map((row) => <a key={row.id} href={'/news/' + row.id} className="block break-words border-b border-[#e1e9ef] py-2 text-sm hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[#23678d]">{shownTitle(row, lang)}</a>)}
              {adminNews.length === 0 && <p className="text-sm">{ko ? '아직 없습니다.' : 'None yet.'}</p>}
            </div>
            <div className="min-w-0 rounded-lg border border-[#d9e4ec] bg-[#f8fafc] p-4">
              <h3 className="mb-2 font-semibold text-[#173a54]">{ko ? '전문가 뉴스' : 'Expert news'}</h3>
              {expertNews.map((row) => <a key={row.id} href={'/news/' + row.id} className="block break-words border-b border-[#e1e9ef] py-2 text-sm hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[#23678d]">{shownTitle(row, lang)}</a>)}
              {expertNews.length === 0 && <p className="text-sm">{ko ? '아직 없습니다.' : 'None yet.'}</p>}
            </div>
          </>
        )}
      </section>

      <section className="min-w-0 rounded-xl border border-[#d9e4ec] bg-white/95 p-5 shadow-sm sm:p-6">
        <h2 className="mb-3 border-l-4 border-[#23678d] pl-2 font-semibold text-[#173a54]">{ko ? '계산기' : 'Calculator'}</h2>
        <div className="flex flex-wrap gap-2 mb-4">{(ko ? calcKo : calcEn).map((name) => <span key={name} className="rounded-md border border-[#d9e4ec] bg-[#f4f8fa] px-3 py-1 text-sm text-[#31566f]">{name}</span>)}</div>
        <a href={href('/calc')} className="inline-block rounded-lg bg-[#173a54] px-5 py-2.5 font-semibold text-white transition hover:bg-[#245d80] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23678d]">{loggedIn ? (ko ? '계산기 열기' : 'Open calculator') : (ko ? '가입하고 계산기 보기' : 'Join to use the calculator')}</a>
      </section>

      <section className="min-w-0 rounded-xl border border-[#d9e4ec] bg-white/95 p-5 shadow-sm sm:p-6">
        <h2 className="mb-3 border-l-4 border-[#23678d] pl-2 font-semibold text-[#173a54]">{ko ? '전문가 분야' : 'Expert fields'}</h2>
        <div className="grid grid-cols-2 gap-2">{(ko ? fieldsKo : fieldsEn).map((name) => <a key={name} href={href('/experts')} className="min-w-0 break-words rounded-lg border border-[#d9e4ec] bg-[#f4f8fa] px-3 py-3 text-sm text-[#31566f] transition hover:bg-[#e7f0f6] focus-visible:outline-2 focus-visible:outline-[#23678d]">{name}</a>)}</div>
      </section>
    </div>
  )
}
