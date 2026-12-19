'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Digest = { id: string; title: string; summary: string; published_on: string; source_name: string | null }
type PostHit = { id: string; title: string }
type WorldHit = { title: string; url: string; source: string }

export default function NewsPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [rows, setRows] = useState<Digest[]>([])
  const [posts, setPosts] = useState<PostHit[]>([])
  const [world, setWorld] = useState<WorldHit[]>([])
  const [note, setNote] = useState('')
  const [q, setQ] = useState('')
  const [show, setShow] = useState(20)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setAllowed(false)
      const { data: profile } = await supabase.from('profiles').select('approved, is_admin').eq('id', data.user.id).single()
      const ok = !!profile?.is_admin || !!profile?.approved
      setAllowed(ok)
      if (!ok) return
      const { data: news } = await supabase.from('news_digests').select('id, title, summary, published_on, source_name').order('published_on', { ascending: false })
      setRows(news || [])
    })
  }, [])

  const search = async (event: React.FormEvent) => {
    event.preventDefault()
    const word = q.trim()
    setPosts([])
    setWorld([])
    setNote('찾는 중입니다.')
    if (word.length < 2) return
    const supabase = createClient()
    const safe = word.replace(/[%_,.()]/g, ' ')
    const { data } = await supabase.from('posts').select('id, title').or(`title.ilike.%${safe}%,content.ilike.%${safe}%`).limit(8)
    setPosts(data || [])
    const res = await fetch('/api/news-search?q=' + encodeURIComponent(word))
    const json = await res.json()
    setWorld(json.items || [])
    setNote(json.note || '')
  }

  const siteNews = rows.filter((row) => {
    const word = q.trim().toLowerCase()
    if (!word) return true
    return [row.title, row.summary, row.source_name].join(' ').toLowerCase().includes(word)
  })
  const encoded = encodeURIComponent((q || 'plastic') + ' plastic')

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8 max-w-xl mx-auto"><h1 className="text-2xl font-bold mb-3">플라스틱 뉴스</h1><p>승인된 학생부터 볼 수 있습니다.</p></div>

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">플라스틱 뉴스</h1>
      <form onSubmit={search} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="예: extrusion coating, 재활용" className="flex-1 px-3 py-2 border border-[var(--border)] rounded-lg bg-white" />
        <button className="btn-primary" style={{ color: '#fff' }}>검색</button>
      </form>
      <div className="flex flex-wrap gap-3 text-sm">
        <a href={'https://www.google.com/search?q=' + encoded} target="_blank" rel="noreferrer">Google</a>
        <a href={'https://search.naver.com/search.naver?query=' + encodeURIComponent((q || '플라스틱') + ' 플라스틱')} target="_blank" rel="noreferrer">Naver</a>
        <a href={'https://search.yahoo.com/search?p=' + encoded} target="_blank" rel="noreferrer">Yahoo</a>
        <a href={'https://scholar.google.com/scholar?q=' + encoded} target="_blank" rel="noreferrer">논문 검색</a>
      </div>
      <section className="card p-4">
        <h2 className="font-semibold mb-2">이 사이트에 올린 뉴스</h2>
        {siteNews.slice(0, show).map((row) => (
          <a key={row.id} href={'/news/' + row.id} className="flex justify-between gap-4 py-2 border-b border-[var(--border)] text-sm">
            <span>{row.title}</span>
            <span className="shrink-0 text-[var(--foreground)]/60">{row.published_on}</span>
          </a>
        ))}
        {siteNews.length > show && <button type="button" className="text-sm mt-3 text-[var(--accent)]" onClick={() => setShow((n) => n + 20)}>더 보기</button>}
      </section>
      {posts.length > 0 && (
        <section className="card p-4">
          <h2 className="font-semibold mb-2">이 사이트 게시글</h2>
          {posts.map((post) => <a key={post.id} href={'/posts/' + post.id} className="block py-2 text-sm">{post.title}</a>)}
        </section>
      )}
      {(world.length > 0 || note) && (
        <section className="card p-4">
          <h2 className="font-semibold mb-2">세계에서 겹친 자료</h2>
          {note && <p className="text-sm mb-2">{note}</p>}
          {world.map((item) => (
            <a key={item.url} href={item.url} target="_blank" rel="noreferrer" className="block py-2 text-sm">
              {item.title}<span className="text-[var(--foreground)]/60"> · {item.source}</span>
            </a>
          ))}
        </section>
      )}
    </div>
  )
}
