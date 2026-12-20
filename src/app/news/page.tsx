'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Digest = { id: string; title: string; title_ko?: string | null; summary: string; published_on: string; source_name: string | null; source_url?: string | null; audience: string | null; country?: string | null; topic?: string | null }
type Draft = { title: string; sourceName: string; sourceUrl: string; summary: string }
const empty: Draft = { title: '', sourceName: '', sourceUrl: '', summary: '' }
const pageSize = 3
const help = ['미국', '독일', '일본', '한국', '중국', '사우디아라비아', '벨기에', '프랑스', '이탈리아', '대만']
const receive = ['베트남', '인도', '인도네시아', '태국', '멕시코', '튀르키예', '폴란드', '브라질', '이집트', '방글라데시']
const topicNames = ['원료', '시장', '필름', '연포장', '전자소재', '메디칼', '광학소재', '에너지', '자동차', '건축', '전기요금', '투자']

function PlasticPages({ page, total, onChange }: { page: number; total: number; onChange: (next: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null
  const start = Math.max(1, Math.min(page - 4, pages - 9))
  const end = Math.min(pages, start + 9)
  const letters: [string, string][] = [
    ['P', '#4285F4'], ['l', '#EA4335'],
    ...Array.from({ length: Math.min(page, 8) }, () => ['a', '#FBBC05'] as [string, string]),
    ['s', '#4285F4'], ['t', '#34A853'], ['i', '#EA4335'], ['c', '#4285F4'],
  ]
  return (
    <div className="mt-4 text-center">
      <div className="text-xl font-medium tracking-tight">{letters.map(([letter, color], index) => <span key={letter + index} style={{ color }}>{letter}</span>)}</div>
      <div className="mt-1 flex flex-wrap justify-center gap-2 text-sm">
        {page > 1 && <button type="button" onClick={() => onChange(page - 1)}>이전</button>}
        {Array.from({ length: end - start + 1 }, (_, index) => start + index).map((number) => (
          <button type="button" key={number} onClick={() => onChange(number)} className={number === page ? 'font-bold text-[var(--accent)]' : ''}>{number}</button>
        ))}
        {page < pages && <button type="button" onClick={() => onChange(page + 1)}>다음</button>}
      </div>
    </div>
  )
}

export default function NewsPage() {
  const [ready, setReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isExpert, setIsExpert] = useState(false)
  const [rows, setRows] = useState<Digest[]>([])
  const [country, setCountry] = useState('미국')
  const [topic, setTopic] = useState('원료')
  const [page, setPage] = useState(1)
  const [adminDraft, setAdminDraft] = useState<Draft>(empty)
  const [expertDraft, setExpertDraft] = useState<Draft>(empty)
  const [adminMessage, setAdminMessage] = useState('')
  const [expertMessage, setExpertMessage] = useState('')

  const load = async () => {
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return
    const { data: profile } = await supabase.from('profiles').select('approved, is_admin, member_level').eq('id', auth.user.id).single()
    const admin = !!profile?.is_admin
    const expert = !!profile?.approved && profile?.member_level === 'expert'
    setIsAdmin(admin)
    setIsExpert(expert)
    if (!admin && !expert) return
    const { data: news } = await supabase.from('news_digests').select('id, title, title_ko, summary, published_on, source_name, source_url, audience, country, topic').order('published_on', { ascending: false })
    setRows((news || []) as Digest[])
  }

  useEffect(() => { load().finally(() => setReady(true)) }, [])

  const save = async (audience: 'admin' | 'expert', draft: Draft) => {
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return '로그인이 필요합니다.'
    const { error } = await supabase.from('news_digests').insert({
      title: draft.title.trim(), summary: draft.summary.trim(),
      source_name: draft.sourceName.trim() || null, source_url: draft.sourceUrl.trim() || null,
      published_on: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' }),
      audience, user_id: auth.user.id,
    })
    if (error) return error.message
    await load()
    return ''
  }

  const remove = async (id: string) => {
    const supabase = createClient()
    await supabase.from('news_digests').delete().eq('id', id)
    setRows((prev) => prev.filter((row) => row.id !== id))
  }

  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white'
  const adminRows = rows.filter((row) => row.audience !== 'expert')
  const expertNews = rows.filter((row) => row.audience === 'expert')
  const loose = adminRows.filter((row) => !row.country || !topicNames.includes(row.topic || ''))
  const picked = adminRows.filter((row) => row.country === country && row.topic === topic).sort((a, b) => {
    const aRelated = a.summary?.startsWith('세계 동향') ? 1 : 0
    const bRelated = b.summary?.startsWith('세계 동향') ? 1 : 0
    if (aRelated !== bRelated) return aRelated - bRelated
    return (b.published_on || '').localeCompare(a.published_on || '')
  })
  const shown = picked.slice((page - 1) * pageSize, page * pageSize)
  const countOf = (name: string) => adminRows.filter((row) => row.country === name).length

  const chooseCountry = (name: string) => { setCountry(name); setTopic('원료'); setPage(1) }
  const chooseTopic = (name: string) => { setTopic(name); setPage(1) }
  const countryButton = (name: string) => (
    <button type="button" key={name} onClick={() => chooseCountry(name)} className="rounded-full border px-3 py-1 text-sm" style={country === name ? { background: '#8a5a32', color: '#fff', borderColor: '#8a5a32' } : {}}>
      {name} <span className="text-xs opacity-70">{countOf(name)}</span>
    </button>
  )
  const fields = (draft: Draft, setDraft: (next: Draft) => void) => (
    <>
      <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="제목" className={field} required />
      <input value={draft.sourceName} onChange={(e) => setDraft({ ...draft, sourceName: e.target.value })} placeholder="출처 이름" className={field} />
      <input value={draft.sourceUrl} onChange={(e) => setDraft({ ...draft, sourceUrl: e.target.value })} placeholder="https:// 원문 주소" className={field} />
      <textarea value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} placeholder="직접 적은 검토 메모. 기사 본문 번역은 붙이지 마세요." rows={4} className={field} required />
    </>
  )

  if (!ready) return <p className="text-center py-10">확인 중...</p>
  if (!isAdmin && !isExpert) return <div className="card p-8 max-w-xl mx-auto"><h1 className="text-2xl font-bold mb-3">플라스틱 뉴스</h1><p>관리자 뉴스와 전문가 뉴스는 해당 등급만 볼 수 있습니다.</p></div>

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">플라스틱 뉴스</h1>
      {isAdmin && (
        <section className="card p-4 space-y-4">
          <h2 className="font-semibold">관리자 개인 검토</h2>
          <p className="text-sm">나라를 누르면 분야가 열리고, 분야를 누르면 그 칸의 뉴스만 보입니다. 한 화면에는 중요한 3개이고, 나머지는 Plastic 번호에 있습니다.</p>
          <div>
            <p className="text-sm font-semibold mb-2">도움을 주는 10개국</p>
            <div className="flex flex-wrap gap-2">{help.map(countryButton)}</div>
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">도움을 받는 10개국</p>
            <div className="flex flex-wrap gap-2">{receive.map(countryButton)}</div>
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">{country}의 분야</p>
            <div className="flex flex-wrap gap-2">
              {topicNames.map((name) => {
                const count = adminRows.filter((row) => row.country === country && row.topic === name).length
                return (
                  <button type="button" key={name} onClick={() => chooseTopic(name)} className="rounded-full border px-3 py-1 text-sm" style={topic === name ? { background: '#8a5a32', color: '#fff', borderColor: '#8a5a32' } : {}}>
                    {name} <span className="text-xs opacity-70">{count}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <div className="border-t border-[var(--border)] pt-4">
            <h3 className="font-semibold mb-3">{country} · {topic} · 중요 뉴스 {Math.min(pageSize, picked.length)}건 <span className="text-sm font-normal text-[var(--foreground)]/60">저장 {picked.length}건</span></h3>
            {shown.length === 0 && <p className="text-sm">이 칸에는 아직 없습니다.</p>}
            <div className="space-y-4">
              {shown.map((row, rowIndex) => (
                <div key={row.id}>
                  <a href={'/news/' + row.id} className="font-medium">{(page - 1) * pageSize + rowIndex + 1}. {row.title_ko || row.title}</a>
                  <p className="text-xs text-[var(--foreground)]/60">{row.published_on} · {row.source_name || '출처 없음'}</p>
                  {row.summary?.startsWith('세계 동향') && <p className="text-xs">세계 동향으로 본 방향</p>}
                  {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="text-xs text-[var(--accent)]">원문</a>}
                  <button type="button" onClick={() => remove(row.id)} className="ml-2 text-xs text-red-600">삭제</button>
                </div>
              ))}
            </div>
            <PlasticPages page={page} total={picked.length} onChange={setPage} />
          </div>
          {loose.length > 0 && (
            <div>
              <h3 className="font-semibold mb-2">나라·분야가 없는 이전 뉴스</h3>
              {loose.slice(0, 20).map((row) => (
                <p key={row.id} className="text-sm py-1 border-b border-[var(--border)]">
                  <a href={'/news/' + row.id}>{row.title_ko || row.title}</a>
                  <button type="button" onClick={() => remove(row.id)} className="ml-2 text-xs text-red-600">삭제</button>
                </p>
              ))}
            </div>
          )}
          <form onSubmit={async (event) => { event.preventDefault(); const error = await save('admin', adminDraft); setAdminMessage(error || '관리자 메모를 올렸습니다.'); if (!error) setAdminDraft(empty) }} className="space-y-3 border-t border-[var(--border)] pt-4">
            <h3 className="font-semibold">관리자 메모 직접 올리기</h3>
            {fields(adminDraft, setAdminDraft)}
            {adminMessage && <p className="text-sm">{adminMessage}</p>}
            <button className="btn-primary" style={{ color: '#fff' }}>관리자 뉴스 올리기</button>
          </form>
        </section>
      )}

      <section className="card p-4 space-y-4">
        <h2 className="font-semibold">전문가가 올린 뉴스</h2>
        {expertNews.map((row) => (
          <a key={row.id} href={'/news/' + row.id} className="flex justify-between gap-4 py-2 border-b border-[var(--border)] text-sm">
            <span>{row.title}</span><span>{row.published_on}</span>
          </a>
        ))}
        {expertNews.length === 0 && <p className="text-sm">아직 없습니다.</p>}
        <form onSubmit={async (event) => { event.preventDefault(); const error = await save('expert', expertDraft); setExpertMessage(error || '전문가 뉴스로 올렸습니다.'); if (!error) setExpertDraft(empty) }} className="space-y-3 border-t border-[var(--border)] pt-4">
          <h3 className="font-semibold">전문가 뉴스 올리기</h3>
          {fields(expertDraft, setExpertDraft)}
          {expertMessage && <p className="text-sm">{expertMessage}</p>}
          <button className="btn-primary" style={{ color: '#fff' }}>전문가 뉴스 올리기</button>
        </form>
      </section>
    </div>
  )
}
