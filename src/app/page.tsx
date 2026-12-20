'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/lib/i18n'

const notices = [
  '자료를 보려면 로그인이 필요합니다.',
  '등급에 따라 열리는 자료가 다릅니다.',
]
const fields = ['수지·소재', '성형·가공', '코팅·라미', '재활용', '금형·설비']
const calcItems = ['코어 치수', '수지·라미 두께', '코팅', '권취 길이와 지름']

export default function Home() {
  const { t, lang } = useI18n()
  const [loggedIn, setLoggedIn] = useState(false)
  const [boards, setBoards] = useState<string[]>([])
  const [posts, setPosts] = useState<string[]>([])
  const [news, setNews] = useState<string[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setLoggedIn(!!data.user))
    supabase.rpc('home_teasers').then(async ({ data }) => {
      if (!data) return
      setBoards((data.boards || []).map((item: { name: string }) => item.name))
      setPosts((data.posts || []).map((item: { title: string }) => item.title))
      const rows = (data.news || []) as { title?: string; title_ko?: string | null }[]
      const english = rows.map((item) => item.title || '')
      if (lang === 'en') {
        setNews(english)
        return
      }
      const korean = rows.map((item) => item.title_ko || '')
      if (korean.length > 0 && korean.every((title) => /[가-힣]/.test(title))) {
        setNews(korean)
        return
      }
      const response = await fetch('/api/headline-ko', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titles: english, lang: 'ko' }),
      })
      const json = await response.json()
      setNews(json.titles || english)
    })
  }, [lang])

  const href = (path: string) => (loggedIn ? path : '/login')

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
        {(lang === 'en'
          ? ['Log in to read the material.', 'What opens depends on your level.']
          : notices
        ).map((item) => <p key={item} className="text-sm mb-2">{item}</p>)}
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">{t.board}</h2>
        <div className="flex gap-2 mb-4">{boards.map((name) => <span key={name} className="text-sm border rounded-full px-3 py-1">{name}</span>)}</div>
        {posts.map((title) => <a key={title} href={href('/posts')} className="block text-sm py-1 hover:text-[var(--accent)]">{title}</a>)}
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">{lang === 'en' ? 'News' : '뉴스'}</h2>
        {news.map((title) => <a key={title} href={href('/news')} className="block text-sm py-1 hover:text-[var(--accent)]">{title}</a>)}
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">{lang === 'en' ? 'Calculator' : '계산기'}</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {(lang === 'en' ? ['Core size', 'Resin and laminate', 'Coating', 'Roll length and diameter'] : calcItems).map((name) => <span key={name} className="text-sm border rounded-full px-3 py-1">{name}</span>)}
        </div>
        <a href={href('/calc')} className="btn-primary inline-block">{loggedIn ? (lang === 'en' ? 'Open calculator' : '계산기 열기') : (lang === 'en' ? 'Join to use the calculator' : '가입하고 계산기 보기')}</a>
        {!loggedIn && <p className="text-xs mt-3">{lang === 'en' ? 'The calculator is visible to members.' : '계산 화면은 가입한 회원만 볼 수 있습니다.'}</p>}
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">{lang === 'en' ? 'Expert fields' : '전문가 분야'}</h2>
        <div className="grid grid-cols-2 gap-2">
          {(lang === 'en' ? ['Resins', 'Processing', 'Coating and lamination', 'Recycling', 'Molds and equipment'] : fields).map((name) => <a key={name} href={href('/experts')} className="border rounded-xl px-3 py-3 text-sm">{name}</a>)}
        </div>
        {!loggedIn && <p className="text-xs mt-3">{lang === 'en' ? 'Log in to open a field. Names are not shown here.' : '분야를 눌러 내용을 보려면 로그인하세요. 사람 이름은 여기에 나오지 않습니다.'}</p>}
      </section>
    </div>
  )
}
