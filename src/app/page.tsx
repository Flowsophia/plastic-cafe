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
  const { t } = useI18n()
  const [loggedIn, setLoggedIn] = useState(false)
  const [boards, setBoards] = useState<string[]>([])
  const [posts, setPosts] = useState<string[]>([])
  const [news, setNews] = useState<string[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setLoggedIn(!!data.user))
    supabase.rpc('home_teasers').then(({ data }) => {
      if (!data) return
      setBoards((data.boards || []).map((item: { name: string }) => item.name))
      setPosts((data.posts || []).map((item: { title: string }) => item.title))
      setNews((data.news || []).map((item: { title: string }) => item.title))
    })
  }, [])

  const href = (path: string) => (loggedIn ? path : '/login')

  return (
    <div className="space-y-6 max-w-3xl">
      <section className="card p-8">
        <p className="text-sm text-[var(--accent)] mb-3">Plastic Cafe</p>
        <h1 className="text-3xl font-bold mb-4">플라스틱을 이야기하는 자리</h1>
        <p className="mb-6">{t.intro1}<br />{t.intro2}</p>
        <a href={href('/posts')} className="btn-primary inline-block">{loggedIn ? t.board : '로그인하고 보기'}</a>
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">알림</h2>
        {notices.map((item) => <p key={item} className="text-sm mb-2">{item}</p>)}
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">게시판</h2>
        <div className="flex gap-2 mb-4">{boards.map((name) => <span key={name} className="text-sm border rounded-full px-3 py-1">{name}</span>)}</div>
        {posts.map((title) => <a key={title} href={href('/posts')} className="block text-sm py-1 hover:text-[var(--accent)]">{title}</a>)}
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">뉴스</h2>
        {news.map((title) => <a key={title} href={href('/news')} className="block text-sm py-1 hover:text-[var(--accent)]">{title}</a>)}
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">계산기</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {calcItems.map((name) => <span key={name} className="text-sm border rounded-full px-3 py-1">{name}</span>)}
        </div>
        <a href={href('/calc')} className="btn-primary inline-block">{loggedIn ? '계산기 열기' : '가입하고 계산기 보기'}</a>
        {!loggedIn && <p className="text-xs mt-3">계산 화면은 가입한 회원만 볼 수 있습니다.</p>}
      </section>

      <section className="card p-6">
        <h2 className="font-semibold mb-3">전문가 분야</h2>
        <div className="grid grid-cols-2 gap-2">
          {fields.map((name) => <a key={name} href={href('/experts')} className="border rounded-xl px-3 py-3 text-sm">{name}</a>)}
        </div>
        {!loggedIn && <p className="text-xs mt-3">분야를 눌러 내용을 보려면 로그인하세요. 사람 이름은 여기에 나오지 않습니다.</p>}
      </section>
    </div>
  )
}
