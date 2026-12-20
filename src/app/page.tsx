'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/lib/i18n'

const notices = ['자료를 보려면 로그인이 필요합니다.', '등급에 따라 열리는 자료가 다릅니다.']
const fields = ['수지·소재', '성형·가공', '코팅·라미', '재활용', '금형·설비']
const calcItems = ['코어 치수', '수지·라미 두께', '코팅', '권취 길이와 지름']
type NewsRow = { id: string; title: string; title_ko?: string | null; audience?: string | null }

function shownTitle(row: NewsRow, lang: string) {
  if (lang === 'en') return row.title
  if (row.title_ko && /[가-힣]/.test(row.title_ko)) return row.title_ko
  return row.title
}

export default function Home() {
  const { t, lang } = useI18n()
  const [loggedIn, setLoggedIn] = useState(false)
  const [boards, setBoards] = useState<string[]>([])
  const [posts, setPosts] = useState<string[]>([])
  const [adminNews, setAdminNews] = useState<NewsRow[]>([])
  const [expertNews, setExpertNews] = useState<NewsRow[]>([])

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
      if (!user) {
        setAdminNews([])
        setExpertNews([])
        return
      }
      const { data: rows } = await supabase.from('news_digests').select('id, title, title_ko, audience, published_on').order('published_on', { ascending: false }).limit(40)
      const list = (rows || []) as NewsRow[]
      setAdminNews(list.filter((row) => row.audience !== 'expert').slice(0, 5))
      setExpertNews(list.filter((row) => row.audience === 'expert').slice(0, 5))
    })
  }, [lang])

  const href = (path: string) => (loggedIn ? path : '/login')
  const newsLine = (row: NewsRow) => (
    <a key={row.id} href={'/news/' + row.id} className="block text-sm py-1 hover:text-[var(--accent)]">{shownTitle(row, lang)}</a>
  )

  return (
    <div className="space-y-6 max-w-3xl">
      <section className="card p-8">
        <p className="text-sm text-[var(--accent)] mb-3">Plastic Cafe</p>
        <h1 className="text-3xl font-bold mb-4">{lang === 'en' ? 'A place to talk about plastics' : '플라스틱을 이야기하는 자리'}</h1>
        <p className="mb-6">{t.intro1}<br />{t.intro2}</p>
        <a href={href('/posts')} className="btn-primary inline-block">{loggedIn ? t.board : lang === 'en' ? 'Log in to read' : '로그인하고 보기'}</a>
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">{lang === 'en' ? 'Notices' : '알림'}</h2>
        {(lang === 'en' ? ['Log in to read the material.', 'What opens depends on your level.'] : notices).map((item) => <p key={item} className="text-sm mb-2">{item}</p>)}
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">{t.board}</h2>
        <div className="flex gap-2 mb-4">{boards.map((name) => <span key={name} className="text-sm border rounded-full px-3 py-1">{name}</span>)}</div>
        {posts.map((title) => <a key={title} href={href('/posts')} className="block text-sm py-1 hover:text-[var(--accent)]">{title}</a>)}
      </section>

      <section className="card p-6 space-y-4">
        <h2 className="font-semibold">{lang === 'en' ? 'News' : '뉴스'}</h2>
        {!loggedIn && <p className="text-sm">{lang === 'en' ? 'Log in to see admin and expert news.' : '관리자 뉴스와 전문가 뉴스는 로그인 후 보입니다.'}</p>}
        {loggedIn && (
          <>
            <div>
              <h3 className="text-sm font-semibold mb-1">{lang === 'en' ? 'Admin news' : '관리자 뉴스'}</h3>
              {adminNews.map(newsLine)}
              {adminNews.length === 0 && <p className="text-sm">아직 없습니다.</p>}
            </div>
            <div>
              <h3 className="text-sm font-semibold mb-1">{lang === 'en' ? 'Expert news' : '전문가 뉴스'}</h3>
              {expertNews.map(newsLine)}
              {expertNews.length === 0 && <p className="text-sm">아직 없습니다.</p>}
            </div>
            <a href="/news" className="inline-block text-sm text-[var(--accent)]">{lang === 'en' ? 'Open the news table' : '뉴스 표 열기'}</a>
          </>
        )}
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">{lang === 'en' ? 'Calculator' : '계산기'}</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {(lang === 'en' ? ['Core size', 'Resin and laminate', 'Coating', 'Roll length and diameter'] : calcItems).map((name) => <span key={name} className="text-sm border rounded-full px-3 py-1">{name}</span>)}
        </div>
        <a href={href('/calc')} className="btn-primary inline-block">{loggedIn ? (lang === 'en' ? 'Open calculator' : '계산기 열기') : (lang === 'en' ? 'Join to use the calculator' : '가입하고 계산기 보기')}</a>
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">{lang === 'en' ? 'Expert fields' : '전문가 분야'}</h2>
        <div className="grid grid-cols-2 gap-2">
          {(lang === 'en' ? ['Resins', 'Processing', 'Coating and lamination', 'Recycling', 'Molds and equipment'] : fields).map((name) => <a key={name} href={href('/experts')} className="border rounded-xl px-3 py-3 text-sm">{name}</a>)}
        </div>
      </section>
    </div>
  )
}
