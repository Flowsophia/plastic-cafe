'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Digest = { id: string; title: string; title_ko?: string | null; summary: string; published_on: string; source_name: string | null; source_url?: string | null; audience: string | null; country?: string | null; topic?: string | null }
type Draft = { title: string; sourceName: string; sourceUrl: string; summary: string }
const empty: Draft = { title: '', sourceName: '', sourceUrl: '', summary: '' }
const help = ['미국', '독일', '일본', '한국', '중국', '사우디아라비아', '벨기에', '프랑스', '이탈리아', '대만']
const receive = ['베트남', '인도', '인도네시아', '태국', '멕시코', '튀르키예', '폴란드', '브라질', '이집트', '방글라데시']
const topicNames = ['원료', '시장', '필름', '연포장', '전자소재', '메디칼', '광학소재', '에너지', '자동차', '건축', '전기요금', '투자']

export default function NewsPage() {
  const [ready, setReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isExpert, setIsExpert] = useState(false)
  const [rows, setRows] = useState<Digest[]>([])
  const [group, setGroup] = useState<'help' | 'receive'>('help')
  const [country, setCountry] = useState('전체')
  const [topic, setTopic] = useState('전체')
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
    if (admin) await fetch('/api/news-daily')
    const { data: news } = await supabase.from('news_digests').select('id, title, title_ko, summary, published_on, source_name, source_url, audience, country, topic').order('published_on', { ascending: false })
    setRows(news || [])
  }

  useEffect(() => { load().finally(() => setReady(true)) }, [])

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

  const remove = async (id: string) => {
    const supabase = createClient()
    await supabase.from('news_digests').delete().eq('id', id)
    setRows((prev) => prev.filter((row) => row.id !== id))
  }

  const names = group === 'help' ? help : receive
  const adminNews = rows.filter((row) => row.audience !== 'expert' && (country === '전체' || row.country === country) && (topic === '전체' || row.topic === topic) && (country !== '전체' || !row.country || names.includes(row.country)))
  const expertNews = rows.filter((row) => row.audience === 'expert')
  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white'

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
        <section className="card p-4 space-y-3">
          <h2 className="font-semibold">관리자 개인 검토</h2>
          <p className="text-sm">이 칸은 관리자만 봅니다. 회원에게 공개되지 않습니다. 개인 검토용이라는 표시만으로 저작권 책임이 없어지지는 않아서, 기사 본문과 3,000자 번역은 저장하지 않습니다. 나라, 주제, 한글 제목, 원문 제목, 링크만 남고 직접 삭제하기 전까지 쌓입니다.</p>
          <p className="text-sm">도움을 주는 나라는 원료·설비·기술·자본을 주로 공급하는 나라입니다. 도움을 받는 나라는 공장·원료·투자를 주로 받아들이는 나라입니다. 공식 순위가 아닙니다.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => { setGroup('help'); setCountry('전체') }} className="btn-primary" style={{ color: '#fff' }}>도움을 주는 10개국</button>
            <button type="button" onClick={() => { setGroup('receive'); setCountry('전체') }} className="btn-primary" style={{ color: '#fff' }}>도움을 받는 10개국</button>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={() => setCountry('전체')}>전체</button>
            {names.map((name) => <button type="button" key={name} onClick={() => setCountry(name)} className={country === name ? 'font-bold text-[var(--accent)]' : ''}>{name}</button>)}
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={() => setTopic('전체')}>모든 주제</button>
            {topicNames.map((name) => <button type="button" key={name} onClick={() => setTopic(name)} className={topic === name ? 'font-bold text-[var(--accent)]' : ''}>{name}</button>)}
          </div>
          {adminNews.map((row) => (
            <article key={row.id} className="border-t border-[var(--border)] py-3 text-sm">
              <p className="text-xs text-[var(--foreground)]/60">{row.published_on} · {row.country || '나라 미정'} · {row.topic || '주제 미정'} · {row.source_name}</p>
              <a href={'/news/' + row.id} className="font-semibold">{row.title_ko || row.title}</a>
              <p className="text-xs">{row.title}</p>
              {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="text-[var(--accent)]">원문 링크</a>}
              <button type="button" onClick={() => remove(row.id)} className="block text-xs text-red-600 mt-1">삭제</button>
            </article>
          ))}
          {adminNews.length === 0 && <p className="text-sm">이 조건의 저장된 제목이 아직 없습니다. 아침 수집 뒤 쌓입니다.</p>}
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
      <p className="text-xs text-[var(--foreground)]/60">게시물의 수정·삭제나 링크 제외를 원하시면 asiafield@msn.com 으로 연락해 주세요. 기사 사진과 원문 본문은 가져오지 않습니다.</p>
    </div>
  )
}
