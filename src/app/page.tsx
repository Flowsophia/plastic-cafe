'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/lib/i18n'

const noticesKo = ['자료를 보려면 로그인이 필요합니다.', '등급에 따라 열리는 자료가 다릅니다.']
const noticesEn = ['Log in to read the material.', 'What opens depends on your level.']
const fieldsKo = ['수지·소재', '성형·가공', '코팅·라미', '재활용', '금형·설비']
const fieldsEn = ['Resins', 'Processing', 'Coating and lamination', 'Recycling', 'Molds and equipment']
const calcKo = ['코어 치수', '수지·라미 두께', '코팅', '권취 길이와 지름']
const calcEn = ['Core size', 'Resin and laminate', 'Coating', 'Roll length and diameter']
const equipmentPhotos = [
  {file:'macchi-r-pod-flex.webp', width:1600, height:1528, maker:'Macchi', name:'R-POD FLEX', ko:'재생원료 블로운 필름 라인', en:'Recycled-resin blown film line', source:'https://www.pactivekorea.com/sub322.html'},
  {file:'syncro-blown-film.webp', width:1553, height:1540, maker:'Syncro', name:'Blown Film Process', ko:'블로운 필름 공정 시스템', en:'Blown film process system', source:'https://www.pactivekorea.com/sub323.html'},
  {file:'hildebrand-pilot.png', width:659, height:547, maker:'Hildebrand', name:'Web Cleaning Pilot', ko:'웹 클리닝·정전기 제어 파일럿', en:'Web cleaning and static control pilot', source:'https://www.pactivekorea.com/sub318.html'},
  {file:'delcom-20j3-hybrid.webp', width:1500, height:750, maker:'Delcom', name:'20J3 Hybrid', ko:'비접촉 박막 계측기', en:'Non-contact thin-film measurement', source:'https://www.pactivekorea.com/sub305.html'},
  {file:'tcs-cooling.webp', width:487, height:236, maker:'Rex Materials', name:'TCS Cooling', ko:'압출 배럴 공랭 열제어', en:'Extrusion barrel air cooling', source:'https://www.pactivekorea.com/sub313.html'}
] as const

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
    <div className="pc-home">
      <section className="pc-hero">
        <div className="pc-hero-image" role="img" aria-label={ko ? '투명 수지 원료' : 'Transparent resin material'}>
          <span className="pc-photo-credit">Pactive Korea</span>
        </div>
        <div className="pc-hero-copy">
          <p className="pc-brand">Plastic Cafe</p>
          <h1>{ko ? '플라스틱을 이야기하는 자리' : 'A place to talk about plastics'}</h1>
          <p className="pc-intro">{t.intro1}<br />{t.intro2}</p>
          <a href={href('/posts')} className="pc-action">{loggedIn ? t.board : ko ? '로그인하고 보기' : 'Log in to read'} <span aria-hidden="true">→</span></a>
        </div>
      </section>

      <section className="pc-time">
        <p className="pc-zone">{zone || 'LOCAL'}</p>
        <h2 className="pc-clock">{clock || '--:--'}</h2>
        <p className="pc-small">{ko ? '브라우저가 알려 준 시각입니다. 이름과 메일은 알 수 없습니다.' : 'This is the time reported by the browser. Name and email are not known.'}</p>
        <div className="pc-machine">
          <p className="pc-kicker">{ko ? '이 시각의 설비' : 'The machine for this hour'}</p>
          <h3 className="pc-machine-title">{machine.name}</h3>
          <p className="pc-body">{machine.text}</p>
        </div>
        <p className="pc-privacy">{ko ? '들어온 경로, 나라, IP는 운영 기록으로만 남습니다.' : 'Path, country, and IP are kept only as an operating record.'}</p>
      </section>

      <section className="pc-topics">
        {topics.map(([name, text]) => (
          <article key={name} className="pc-topic">
            <h2 className="pc-topic-title">{name}</h2>
            <p className="pc-body">{text}</p>
          </article>
        ))}
      </section>

      {isAdmin && (
        <section className="pc-panel pc-wide">
          <h2 className="pc-panel-title">{ko ? '들어온 기록' : 'Visits'}</h2>
          {visits.length === 0 && <p className="pc-note">{ko ? '아직 없습니다. 시크릿 창으로 첫 화면을 한 번 열면 남습니다.' : 'None yet. Open the home page once in a private window.'}</p>}
          {visits.map((visit) => (
            <p key={visit.id} className="pc-list-row">
              {new Date(visit.visited_at).toLocaleString(ko ? 'ko-KR' : 'en-GB')} · {visit.country_header || '-'} {visit.city || ''} · {visit.ip || '-'}
              <br />
              <span className="pc-small">{visit.timezone || '-'} · {visit.referrer || (ko ? '주소 직접 입력' : 'direct')}</span>
            </p>
          ))}
        </section>
      )}

      <section className="pc-panel">
        <h2 className="pc-panel-title">{ko ? '알림' : 'Notices'}</h2>
        {(ko ? noticesKo : noticesEn).map((item) => <p key={item} className="pc-note">{item}</p>)}
      </section>

      <section className="pc-panel">
        <h2 className="pc-panel-title">{t.board}</h2>
        <div className="pc-tags">{boards.map((name) => <span key={name} className="pc-tag">{name}</span>)}</div>
        {posts.map((title) => <a key={title} href={href('/posts')} className="pc-list-link">{title}</a>)}
      </section>

      <section className="pc-panel pc-news pc-wide">
        <h2 className="pc-panel-title pc-wide">{ko ? '뉴스' : 'News'}</h2>
        {!loggedIn && <p className="pc-note pc-wide">{ko ? '관리자 뉴스와 전문가 뉴스는 로그인 후 보입니다.' : 'Admin and expert news appear after login.'}</p>}
        {loggedIn && (
          <>
            <div className="pc-news-column">
              <h3 className="pc-news-title">{ko ? '관리자 뉴스' : 'Admin news'}</h3>
              {adminNews.map((row) => <a key={row.id} href={'/news/' + row.id} className="pc-list-link">{shownTitle(row, lang)}</a>)}
              {adminNews.length === 0 && <p className="pc-note">{ko ? '아직 없습니다.' : 'None yet.'}</p>}
            </div>
            <div className="pc-news-column">
              <h3 className="pc-news-title">{ko ? '전문가 뉴스' : 'Expert news'}</h3>
              {expertNews.map((row) => <a key={row.id} href={'/news/' + row.id} className="pc-list-link">{shownTitle(row, lang)}</a>)}
              {expertNews.length === 0 && <p className="pc-note">{ko ? '아직 없습니다.' : 'None yet.'}</p>}
            </div>
          </>
        )}
      </section>

      <section className="pc-equipment pc-wide" aria-labelledby="pc-equipment-title">
        <div className="pc-equipment-head">
          <h2 id="pc-equipment-title">{ko ? '산업 기술 갤러리' : 'Industrial technology gallery'}</h2>
          <p>{ko ? '소재에서 생산 공정, 측정과 열제어까지' : 'From materials to processes, measurement and thermal control'}</p>
        </div>
        <div className="pc-equipment-grid">
          {equipmentPhotos.map(photo => (
            <a className="pc-equipment-card" href={photo.source} key={photo.file} target="_blank" rel="noopener noreferrer">
              <div className="pc-equipment-photo">
                <Image src={'/pactive/' + photo.file} width={photo.width} height={photo.height}
                  alt={photo.maker + ' ' + (ko ? photo.ko : photo.en)} loading="lazy" unoptimized />
              </div>
              <div className="pc-equipment-label">
                <p className="pc-equipment-maker">{photo.maker}</p>
                <h3>{photo.name}</h3>
                <p>{ko ? photo.ko : photo.en}</p>
                <span className="pc-equipment-link">{ko ? '원본 제품 보기' : 'View source'} <span aria-hidden="true">↗</span></span>
              </div>
            </a>
          ))}
        </div>
        <p className="pc-equipment-credit">{ko ? '이미지 출처: Pactive Korea 및 해당 제조사' : 'Image source: Pactive Korea and respective manufacturers'}</p>
      </section>

      <section className="pc-panel">
        <h2 className="pc-panel-title">{ko ? '계산기' : 'Calculator'}</h2>
        <div className="pc-tags">{(ko ? calcKo : calcEn).map((name) => <span key={name} className="pc-tag">{name}</span>)}</div>
        <a href={href('/calc')} className="pc-action pc-dark-action">{loggedIn ? (ko ? '계산기 열기' : 'Open calculator') : (ko ? '가입하고 계산기 보기' : 'Join to use the calculator')}</a>
      </section>

      <section className="pc-panel">
        <h2 className="pc-panel-title">{ko ? '전문가 분야' : 'Expert fields'}</h2>
        <div className="pc-field-grid">{(ko ? fieldsKo : fieldsEn).map((name) => <a key={name} href={href('/experts')} className="pc-field">{name}</a>)}</div>
      </section>
      <style>{`.pc-home{--pc-ink:#17232a;--pc-muted:#5d676a;--pc-line:#dedfd9;--pc-warm:#c55a3d;position:relative;isolation:isolate;display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--pc-line);color:var(--pc-ink);font-family:"Pretendard","Noto Sans KR",system-ui,sans-serif;line-height:1.65;box-shadow:0 0 0 1px var(--pc-line);margin:0 auto;max-width:992px}
.pc-home::before{content:"";position:fixed;inset:0;background:#eaece8;z-index:-1;pointer-events:none}
.pc-home h1,.pc-home h2,.pc-home h3,.pc-home p{margin:0}
.pc-home .pc-wide,.pc-home .pc-hero,.pc-home .pc-time,.pc-home .pc-topics{grid-column:1/-1}
.pc-home .pc-hero{display:grid;grid-template-columns:1.13fr 1fr;min-height:330px;background:#18292d;color:#fff;overflow:hidden}
.pc-home .pc-hero-image{position:relative;min-height:330px;background:#a9aeaf url('/plastic-resin.jpg') 28% center/cover no-repeat}
.pc-home .pc-photo-credit{position:absolute;bottom:12px;left:14px;font-size:10px;letter-spacing:.08em;background:#17232a9c;color:#fff;padding:3px 7px}
.pc-home .pc-hero-copy{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:40px 36px}
.pc-home .pc-brand{font-size:13px;letter-spacing:.09em;font-weight:700;color:#f1a28b;margin-bottom:18px}
.pc-home .pc-hero h1{font-weight:750;font-size:clamp(26px,3.2vw,38px);letter-spacing:-.045em;line-height:1.26;word-break:keep-all}
.pc-home .pc-intro{font-size:14px;color:#d8dfdb;line-height:1.8;margin-top:18px;word-break:keep-all}
.pc-home .pc-action{display:inline-flex;align-items:center;gap:24px;background:#f8f7f0;color:#1a2b2e;padding:11px 17px;font-size:13px;font-weight:700;text-decoration:none;margin-top:24px}
.pc-home .pc-action:hover{background:#f1c8b8}
.pc-home .pc-action:focus-visible,.pc-home a:focus-visible{outline:2px solid #bd603f;outline-offset:3px}
.pc-home .pc-time{display:grid;grid-template-columns:170px 1fr;gap:4px 27px;align-items:start;padding:22px 28px;background:#f6f6f2}
.pc-home .pc-zone{grid-column:1;font-size:10px;letter-spacing:.12em;font-weight:700;color:var(--pc-muted)}
.pc-home .pc-clock{grid-column:1;grid-row:2;font-size:30px;line-height:1.1;font-weight:690;font-variant-numeric:tabular-nums}
.pc-home .pc-time>.pc-small{grid-column:1;grid-row:3}
.pc-home .pc-machine{grid-column:2;grid-row:1/4;border-left:1px solid var(--pc-line);padding-left:27px}
.pc-home .pc-kicker{font-size:11px;color:var(--pc-warm);font-weight:700}
.pc-home .pc-machine-title{font-size:18px;font-weight:700;margin:3px 0}
.pc-home .pc-body{font-size:13px;line-height:1.8;color:var(--pc-muted);margin-top:7px;word-break:keep-all;overflow-wrap:anywhere}
.pc-home .pc-small,.pc-home .pc-privacy{font-size:11px;color:var(--pc-muted);line-height:1.65}
.pc-home .pc-privacy{grid-column:1/-1;margin-top:8px}
.pc-home .pc-topics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:var(--pc-line)}
.pc-home .pc-topic,.pc-home .pc-panel{background:#fff;padding:24px 26px;min-width:0}
.pc-home .pc-topic{padding:21px 19px;border-top:2px solid #b86a52}
.pc-home .pc-topic-title{font-size:17px;font-weight:700;letter-spacing:-.025em}
.pc-home .pc-panel-title{font-size:20px;font-weight:700;margin-bottom:15px;letter-spacing:-.035em;border-bottom:1px solid var(--pc-line);padding-bottom:10px}
.pc-home .pc-note,.pc-home .pc-list-row{font-size:13px;color:var(--pc-muted);line-height:1.8;overflow-wrap:anywhere}
.pc-home .pc-note+.pc-note{margin-top:5px}
.pc-home .pc-list-row,.pc-home .pc-list-link{display:block;padding:10px 0;border-bottom:1px solid var(--pc-line);overflow-wrap:anywhere}
.pc-home .pc-list-link{font-size:14px;color:var(--pc-ink);text-decoration:none}
.pc-home .pc-list-link:hover,.pc-home .pc-field:hover{color:var(--pc-warm)}
.pc-home .pc-tags{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px}
.pc-home .pc-tag{font-size:12px;background:#f3f4ef;padding:6px 10px;color:#46565a}
.pc-home .pc-news{display:grid;grid-template-columns:1fr 1fr;column-gap:24px;background:#fafaf6}
.pc-home .pc-news .pc-panel-title{border-bottom:2px solid #314a4b}
.pc-home .pc-news-column{min-width:0}
.pc-home .pc-news-title{font-size:14px;font-weight:700;color:var(--pc-warm);margin-bottom:6px}
.pc-home .pc-field-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.pc-home .pc-field{font-size:13px;padding:9px 11px;border:1px solid var(--pc-line);text-decoration:none;overflow-wrap:anywhere}
.pc-home .pc-dark-action{background:#1c3033;color:#fff;margin-top:8px}
.pc-home .pc-dark-action:hover{background:#314a4b}
@media(max-width:680px){.pc-home{grid-template-columns:1fr;gap:1px}.pc-home .pc-hero{grid-template-columns:1fr;min-height:0}.pc-home .pc-hero-image{min-height:210px;background-position:28% center}.pc-home .pc-hero-copy{padding:26px 24px 30px}.pc-home .pc-brand{margin-bottom:12px}.pc-home .pc-hero h1{font-size:30px}.pc-home .pc-intro{margin-top:13px}.pc-home .pc-action{margin-top:18px}.pc-home .pc-time{grid-template-columns:1fr 1.6fr;gap:5px 14px;padding:19px 18px}.pc-home .pc-machine{padding-left:15px}.pc-home .pc-clock{font-size:26px}.pc-home .pc-topics{grid-template-columns:repeat(2,minmax(0,1fr))}.pc-home .pc-topic{padding:17px 15px}.pc-home .pc-panel{padding:20px 18px}.pc-home .pc-news{grid-template-columns:1fr;gap:14px}.pc-home .pc-panel-title{font-size:19px}}
.pc-home .pc-equipment{background:#f1f3f4;padding:28px 26px 22px;min-width:0}
.pc-home .pc-equipment-head{border-bottom:2px solid #1b3446;padding-bottom:14px;margin-bottom:18px}
.pc-home .pc-equipment-head h2{font-size:clamp(20px,3vw,26px);color:#1b3446;letter-spacing:-.04em;font-weight:750}
.pc-home .pc-equipment-head p{font-size:13px;color:#576872;margin-top:4px;word-break:keep-all}
.pc-home .pc-equipment-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
.pc-home .pc-equipment-card{grid-column:span 2;display:flex;flex-direction:column;background:#fff;border:1px solid #d9dfe2;min-width:0;color:#172b3b;text-decoration:none;overflow:hidden}
.pc-home .pc-equipment-card:nth-child(n+4){grid-column:span 3}
.pc-home .pc-equipment-card:hover{border-color:#b66a50}
.pc-home .pc-equipment-photo{height:180px;background:#fff;display:flex;align-items:center;justify-content:center;padding:12px;border-bottom:1px solid #e5e9ec}
.pc-home .pc-equipment-photo img{display:block;max-width:100%;width:100%;height:100%;object-fit:contain}
.pc-home .pc-equipment-label{padding:15px 16px;flex:1;display:flex;flex-direction:column;align-items:flex-start}
.pc-home .pc-equipment-label .pc-equipment-maker{font-size:11px;color:#a64d37;font-weight:750;letter-spacing:.04em}
.pc-home .pc-equipment-label h3{font-size:17px;font-weight:750;line-height:1.3;margin:5px 0;overflow-wrap:anywhere}
.pc-home .pc-equipment-label>p:not(.pc-equipment-maker){font-size:12px;color:#586875;word-break:keep-all}
.pc-home .pc-equipment-link{display:block;color:#214e65;font-size:12px;font-weight:700;padding-top:12px;margin-top:auto}
.pc-home .pc-equipment-credit{color:#53646e;font-size:11px;margin-top:12px}
@media(max-width:680px){.pc-home .pc-equipment{padding:20px 15px}.pc-home .pc-equipment-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.pc-home .pc-equipment-card,.pc-home .pc-equipment-card:nth-child(n+4){grid-column:span 1}.pc-home .pc-equipment-card:last-child{grid-column:1/-1}.pc-home .pc-equipment-photo{height:145px;padding:8px}.pc-home .pc-equipment-label{padding:12px}.pc-home .pc-equipment-label h3{font-size:15px}}
@media(max-width:340px){.pc-home .pc-equipment-grid{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.pc-home *{transition:none!important}}
`}</style>
    </div>
  )
}
