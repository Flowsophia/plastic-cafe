'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Digest = { id: string; title: string; summary: string; published_on: string; source_name: string | null; audience: string | null }
type PostHit = { id: string; title: string }
type WorldHit = { title: string; url: string; source: string }
type Draft = { title: string; sourceName: string; sourceUrl: string; summary: string }

const empty: Draft = { title: '', sourceName: '', sourceUrl: '', summary: '' }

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
  const [adminDraft, setAdminDraft] = useState<Draft>(empty)
  const [expertDraft, setExpertDraft] = useState<Draft>(empty)
  const [adminMessage, setAdminMessage] = useState('')
  const [expertMessage, setExpertMessage] = useState('')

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

  const save = async (audience: 'admin' | 'expert', draft: Draft) => {
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return '로그인이 필요합니다.'
    const { error } = await supabase.from('news_digests').insert({
      title: draft.title.trim(),
      summary: draft.summary.trim(),
      source_name: draft.sourceName.trim() || null,
      source_url: draft.sourceUrl.trim() || null,
      published_on: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' }),
      audience,
      user_id: auth.user.id,
    })
    if (error) return error.message
    await load()
    return ''
  }

  const addAdmin = async (event: React.FormEvent) => {
    event.preventDefault()
    const error = await save('admin', adminDraft)
    setAdminMessage(error || '관리자 뉴스로 올렸습니다.')
    if (!error) setAdminDraft(empty)
  }

  const addExpert = async (event: React.FormEvent) => {
    event.preventDefault()
    const error = await save('expert', expertDraft)
    setExpertMessage(error || '전문가 뉴스로 올렸습니다.')
    if (!error) setExpertDraft(empty)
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

  const fields = (draft: Draft, setDraft: (next: Draft) => void) => (
    <>
      <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="제목" className={field} required />
      <input value={draft.sourceName} onChange={(e) => setDraft({ ...draft, sourceName: e.target.value })} placeholder="출처 이름" className={field} />
      <input value={draft.sourceUrl} onChange={(e) => setDraft({ ...draft, sourceUrl: e.target.value })} placeholder="https:// 원문 주소" className={field} />
      <textarea value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} placeholder="직접 정리한 짧은 사실. 원문 번역은 올리지 마세요." rows={4} className={field} required />
    </>
  )

  if (!ready) return <p className="text-center py-10">확인 중...</p>
  if (!isAdmin && !isExpert) return <div className="card p-8 max-w-xl mx-auto"><h1 className="text-2xl font-bold mb-3">플라스틱 뉴스</h1><p>관리자 뉴스와 전문가 뉴스는 해당 등급만 볼 수 있습니다.</p></div>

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
        <section className="card p-4 space-y-4">
          <h2 className="font-semibold">관리자만 보는 뉴스</h2>
          {list(adminNews)}
          <form onSubmit={addAdmin} className="space-y-3 border-t border-[var(--border)] pt-4">
            <h3 className="font-semibold">관리자 뉴스 올리기</h3>
            {fields(adminDraft, setAdminDraft)}
            {adminMessage && <p className="text-sm">{adminMessage}</p>}
            <button className="btn-primary" style={{ color: '#fff' }}>관리자 뉴스 올리기</button>
          </form>
        </section>
      )}

      <section className="card p-4 space-y-4">
        <h2 className="font-semibold">전문가가 올린 뉴스</h2>
        {list(expertNews)}
        <form onSubmit={addExpert} className="space-y-3 border-t border-[var(--border)] pt-4">
          <h3 className="font-semibold">전문가 뉴스 올리기</h3>
          <p className="text-xs text-[var(--foreground)]/60">이 칸은 전문가 뉴스입니다. 관리자 뉴스와 따로 저장됩니다.</p>
          {fields(expertDraft, setExpertDraft)}
          {expertMessage && <p className="text-sm">{expertMessage}</p>}
          <button className="btn-primary" style={{ color: '#fff' }}>전문가 뉴스 올리기</button>
        </form>
      </section>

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
