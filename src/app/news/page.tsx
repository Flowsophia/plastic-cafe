'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Digest = { id: string; title: string; summary: string; published_on: string; source_name: string | null; audience: string | null }
type PostHit = { id: string; title: string }
type WorldHit = { title: string; url: string; source: string }

export default function NewsPage() {
  const [ready, setReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isExpert, setIsExpert] = useState(false)
  const [rows, setRows] = useState<Digest[]>([])
  const [posts, setPosts] = useState<PostHit[]>([])
  const [world, setWorld] = useState<WorldHit[]>([])
  const [note, setNote] = useState('')
  const [q, setQ] = useState('')
  const [show, setShow] = useState(20)
  const [title, setTitle] = useState('')
  const [sourceName, setSourceName] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [summary, setSummary] = useState('')
  const [message, setMessage] = useState('')

  const load = async () => {
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    const user = auth.user
    if (!user) return
    const { data: profile } = await supabase.from('profiles').select('approved, is_admin, member_level').eq('id', user.id).single()
    const admin = !!profile?.is_admin
    const expert = !!profile?.approved && profile?.member_level === 'expert'
    setIsAdmin(admin)
    setIsExpert(expert)
    if (!admin && !expert) return
    if (admin) await fetch('/api/news-daily')
    const { data: news } = await supabase.from('news_digests').select('id, title, summary, published_on, source_name, audience').order('published_on', { ascending: false })
    setRows(news || [])
  }

  useEffect(() => {
    load().finally(() => setReady(true))
  }, [])

  const search = async (event: React.FormEvent) => {
    event.preventDefault()
    const word = q.trim()
    setPosts([])
    setWorld([])
    setNote('')
    if (word.length < 2) return
    const supabase = createClient()
    const safe = word.replace(/[%_,.()]/g, ' ')
    const { data } = await supabase.from('posts').select('id, title').or(`title.ilike.%${safe}%,content.ilike.%${safe}%`).limit(8)
    setPosts(data || [])
    if (!isAdmin) return
    setNote('찾는 중입니다.')
    const res = await fetch('/api/news-search?q=' + encodeURIComponent(word))
    const json = await res.json()
    setWorld(json.items || [])
    setNote(json.note || '')
  }

  const addNews = async (event: React.FormEvent) => {
    event.preventDefault()
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return
    const audience = isAdmin && !isExpert ? 'admin' : isAdmin ? 'admin' : 'expert'
    const { error } = await supabase.from('news_digests').insert({
      title: title.trim(),
      summary: summary.trim(),
      source_name: sourceName.trim() || null,
      source_url: sourceUrl.trim() || null,
      published_on: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' }),
      audience: isExpert && !isAdmin ? 'expert' : audience,
      user_id: auth.user.id,
    })
    setMessage(error ? error.message : '올렸습니다.')
    if (!error) {
      setTitle('')
      setSourceName('')
      setSourceUrl('')
      setSummary('')
      await load()
    }
  }

  const postAsExpert = async (event: React.FormEvent) => {
    event.preventDefault()
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return
    const { error } = await supabase.from('news_digests').insert({
      title: title.trim(),
      summary: summary.trim(),
      source_name: sourceName.trim() || null,
      source_url: sourceUrl.trim() || null,
      published_on: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' }),
      audience: 'expert',
      user_id: auth.user.id,
    })
    setMessage(error ? error.message : '전문가 뉴스로 올렸습니다.')
    if (!error) {
      setTitle('')
      setSourceName('')
      setSourceUrl('')
      setSummary('')
      await load()
    }
  }

  const visible = rows.filter((row) => {
    const word = q.trim().toLowerCase()
    if (!word) return true
    return [row.title, row.summary, row.source_name].join(' ').toLowerCase().includes(word)
  })
  const adminNews = visible.filter((row) => row.audience !== 'expert')
  const expertNews = visible.filter((row) => row.audience === 'expert')
  const web = encodeURIComponent(q || 'plastic')
  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white'

  if (!ready) return <p className="text-center py-10">확인 중...</p>
  if (!isAdmin && !isExpert) return <div className="card p-8 max-w-xl mx-auto"><h1 className="text-2xl font-bold mb-3">플라스틱 뉴스</h1><p>관리자 뉴스와 전문가 뉴스는 해당 등급만 볼 수 있습니다.</p></div>

  const list = (items: Digest[]) => (
    <>
      {items.slice(0, show).map((row) => (
        <a key={row.id} href={'/news/' + row.id} className="flex justify-between gap-4 py-2 border-b border-[var(--border)] text-sm">
          <span>{row.title}</span>
          <span className="shrink-0 text-[var(--foreground)]/60">{row.published_on}</span>
        </a>
      ))}
      {items.length > show && <button type="button" className="text-sm mt-3 text-[var(--accent)]" onClick={() => setShow((n) => n + 20)}>더 보기</button>}
      {items.length === 0 && <p className="text-sm">아직 없습니다.</p>}
    </>
  )

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">플라스틱 뉴스</h1>
      <form onSubmit={search} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="예: 생분해성" className="flex-1 px-3 py-2 border border-[var(--border)] rounded-lg bg-white" />
        <button className="btn-primary" style={{ color: '#fff' }}>검색</button>
      </form>
      <div className="flex flex-wrap gap-4 text-sm">
        <a href={'https://www.google.com/search?q=' + web + '+news&tbm=nws'} target="_blank" rel="noreferrer">Google 뉴스</a>
        <a href={'https://search.naver.com/search.naver?where=news&query=' + encodeURIComponent(q || '플라스틱')} target="_blank" rel="noreferrer">Naver 뉴스</a>
        <a href={'https://news.search.yahoo.com/search?p=' + web} target="_blank" rel="noreferrer">Yahoo 뉴스</a>
      </div>

      {isAdmin && (
        <section className="card p-4">
          <h2 className="font-semibold mb-2">관리자만 보는 뉴스</h2>
          {list(adminNews)}
        </section>
      )}

      <section className="card p-4">
        <h2 className="font-semibold mb-2">전문가가 올린 뉴스</h2>
        {list(expertNews)}
      </section>

      <form onSubmit={isAdmin ? addNews : postAsExpert} className="card p-4 space-y-3">
        <h2 className="font-semibold">{isAdmin ? '관리자 뉴스 올리기' : '내가 공유할 뉴스'}</h2>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="제목" className={field} required />
        <input value={sourceName} onChange={(e) => setSourceName(e.target.value)} placeholder="출처 이름" className={field} />
        <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https:// 원문 주소" className={field} />
        <textarea value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="직접 정리한 짧은 사실. 원문 번역은 올리지 마세요." rows={4} className={field} required />
        {isAdmin && <p className="text-xs">이 글은 관리자만 봅니다. 전문가 칸에 올리려면 전문가 계정으로 작성하세요.</p>}
        {message && <p className="text-sm">{message}</p>}
        <button className="btn-primary" style={{ color: '#fff' }}>올리기</button>
      </form>

      {posts.length > 0 && (
        <section className="card p-4">
          <h2 className="font-semibold mb-2">이 사이트 게시글</h2>
          {posts.map((post) => <a key={post.id} href={'/posts/' + post.id} className="block py-2 text-sm">{post.title}</a>)}
        </section>
      )}
      {isAdmin && (world.length > 0 || note) && (
        <section className="card p-4">
          <h2 className="font-semibold mb-2">세계에서 겹친 뉴스</h2>
          {note && <p className="text-sm mb-2">{note}</p>}
          {world.map((item) => (
            <a key={item.url} href={item.url} target="_blank" rel="noreferrer" className="block py-2 text-sm border-b border-[var(--border)]">
              {item.title}<span className="block text-xs text-[var(--foreground)]/60">{item.source}</span>
            </a>
          ))}
        </section>
      )}
      <p className="text-xs text-[var(--foreground)]/60">본 뉴스 큐레이션은 정보 공유 목적의 단순 사실 요약 및 링크 제공 서비스입니다. 게시물의 수정·삭제나 링크 제외를 원하시는 권리자께서는 asiafield@msn.com 으로 연락해 주시면 확인 후 신속히 조치하겠습니다. 기사 사진과 원문 본문은 가져오지 않습니다.</p>
    </div>
  )
}
