'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/lib/i18n'

type Digest = { id: string; title: string; title_ko?: string | null; summary: string; published_on: string; source_name: string | null; source_url?: string | null; audience: string | null; country?: string | null; topic?: string | null }
type Draft = { title: string; sourceName: string; sourceUrl: string; summary: string }
const empty: Draft = { title: '', sourceName: '', sourceUrl: '', summary: '' }
const pageSize = 3
const supply = ['미국', '독일', '일본', '한국', '중국', '사우디아라비아', '벨기에', '프랑스', '이탈리아', '대만']
const growing = ['베트남', '인도', '인도네시아', '태국', '멕시코', '튀르키예', '폴란드', '브라질', '이집트', '방글라데시']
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
    <div className="mt-6 border-t border-[#dce5ec] pt-4 text-center">
      <div className="text-xl font-medium tracking-tight">{letters.map(([letter, color], index) => <span key={letter + index} style={{ color }}>{letter}</span>)}</div>
      <div className="mt-2 flex flex-wrap justify-center gap-2 text-sm [&>button]:min-h-9 [&>button]:min-w-9 [&>button]:rounded-md [&>button]:border [&>button]:border-[#d7ddd8] [&>button]:bg-white [&>button]:px-2 [&>button]:hover:bg-[#e7f0f6] [&>button]:focus-visible:outline-2 [&>button]:focus-visible:outline-[#a24d36]">
        {page > 1 && <button type="button" onClick={() => onChange(page - 1)}>이전</button>}
        {Array.from({ length: end - start + 1 }, (_, index) => start + index).map((number) => (
          <button type="button" key={number} onClick={() => onChange(number)} className={number === page ? 'font-bold text-[#1b3033] underline underline-offset-4' : ''}>{number}</button>
        ))}
        {page < pages && <button type="button" onClick={() => onChange(page + 1)}>다음</button>}
      </div>
    </div>
  )
}

export default function NewsPage() {
  const { lang } = useI18n()
  const [koMap, setKoMap] = useState<Record<string, string>>({})
  const [ready, setReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isManager, setIsManager] = useState(false)
  const [isStaff, setIsStaff] = useState(false)
  const [isExpert, setIsExpert] = useState(false)
  const [rows, setRows] = useState<Digest[]>([])
  const [country, setCountry] = useState('미국')
  const [topic, setTopic] = useState('원료')
  const [page, setPage] = useState(1)
  const [adminDraft, setAdminDraft] = useState<Draft>(empty)
  const [expertDraft, setExpertDraft] = useState<Draft>(empty)
  const [editingId, setEditingId] = useState('')
  const [adminMessage, setAdminMessage] = useState('')
  const [expertMessage, setExpertMessage] = useState('')

  const load = async () => {
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return
    const { data: profile } = await supabase.from('profiles').select('approved, is_admin, member_level').eq('id', auth.user.id).single()
    const admin = !!profile?.is_admin && profile?.member_level !== 'manager' && profile?.member_level !== 'staff'
    const manager = profile?.member_level === 'manager' && !!profile?.approved
    const staffer = profile?.member_level === 'staff' && !!profile?.approved
    const expert = !!profile?.approved && profile?.member_level === 'expert'
    setIsAdmin(admin)
    setIsManager(!!manager)
    setIsStaff(!!staffer)
    setIsExpert(expert)
    if (!admin && !manager && !staffer && !expert) return
    const { data: news } = await supabase.from('news_digests').select('id, title, title_ko, summary, published_on, source_name, source_url, audience, country, topic').order('published_on', { ascending: false })
    setRows((news || []) as Digest[])
  }

  useEffect(() => { load().finally(() => setReady(true)) }, [])

  useEffect(() => {
    if (lang !== 'ko') return
    const need = [...new Set(rows.map((row) => row.title).filter((title) => title && !/[가-힣]/.test(title) && !koMap[title]))]
    if (need.length === 0) return
    const run = async () => {
      const next = { ...koMap }
      for (let index = 0; index < need.length; index += 8) {
        const chunk = need.slice(index, index + 8)
        const response = await fetch('/api/headline-ko', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ titles: chunk, lang: 'ko' }),
        }).catch(() => null)
        if (!response || !response.ok) continue
        const json = await response.json()
        chunk.forEach((title, item) => { next[title] = json.titles?.[item] || title })
      }
      setKoMap(next)
    }
    run()
  }, [lang, rows])

  const save = async (audience: 'admin' | 'expert', draft: Draft) => {
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return '로그인이 필요합니다.'
    const payload = {
      title: draft.title.trim(), summary: draft.summary.trim(),
      source_name: draft.sourceName.trim() || null, source_url: draft.sourceUrl.trim() || null,
    }
    const { error } = editingId && audience === 'admin'
      ? await supabase.from('news_digests').update(payload).eq('id', editingId)
      : await supabase.from('news_digests').insert({ ...payload, published_on: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' }), audience, user_id: auth.user.id })
    if (error) return error.message
    setEditingId('')
    await load()
    return ''
  }

  const remove = async (id: string) => {
    const supabase = createClient()
    await supabase.from('news_digests').delete().eq('id', id)
    setRows((prev) => prev.filter((row) => row.id !== id))
  }

  const beginEdit = (row: Digest) => {
    setEditingId(row.id)
    setAdminDraft({ title: row.title || '', sourceName: row.source_name || '', sourceUrl: row.source_url || '', summary: row.summary || '' })
  }

  const label = (row: Digest) => {
    const text = lang === 'en' ? row.title : row.title_ko && /[가-힣]/.test(row.title_ko) ? row.title_ko : koMap[row.title] || row.title
    const suffix = row.source_name ? ' - ' + row.source_name : ''
    return suffix && text.endsWith(suffix) ? text.slice(0, -suffix.length) : text
  }

  const field = 'w-full rounded-sm border border-[#c5d0c8] bg-white px-3 py-2.5 text-sm text-[#1b3033] placeholder:text-[#65756a] focus-visible:outline-2 focus-visible:outline-[#a24d36]'
  const canEditNews = isAdmin || isManager || isStaff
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

  const countryTile = (name: string) => {
    const on = country === name
    return (
      <button type="button" key={name} onClick={() => chooseCountry(name)} className="news-country-button min-w-0 break-words rounded-sm border px-3 py-3 text-left transition hover:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a24d36]" style={on ? { background: '#1b3033', color: '#fff', borderColor: '#1b3033' } : { background: '#fff', borderColor: '#c5d0c8' }}>
        <span className="block text-sm font-medium">{name}</span>
        <span className="text-xs" style={{ opacity: 0.7 }}>{countOf(name)}건</span>
      </button>
    )
  }

  const fields = (draft: Draft, setDraft: (next: Draft) => void) => (
    <>
      <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder={lang === 'en' ? 'Title' : '제목'} className={field} required />
      <input value={draft.sourceName} onChange={(e) => setDraft({ ...draft, sourceName: e.target.value })} placeholder={lang === 'en' ? 'Source name' : '출처 이름'} className={field} />
      <input value={draft.sourceUrl} onChange={(e) => setDraft({ ...draft, sourceUrl: e.target.value })} placeholder="https://" className={field} />
      <textarea value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} placeholder={lang === 'en' ? 'Your own note. Do not paste a translation of the article.' : '직접 적은 검토 메모. 기사 본문 번역은 붙이지 마세요.'} rows={4} className={field} required />
    </>
  )

  if (!ready) return <p className="text-center py-10">{lang === 'en' ? 'Loading...' : '확인 중...'}</p>
  if (!canEditNews && !isExpert) return <div className="mx-auto max-w-xl rounded-md border border-[#d7ddd8] bg-white/95 p-8 shadow-none"><h1 className="text-2xl font-bold mb-3">{lang === 'en' ? 'Plastics news' : '플라스틱 뉴스'}</h1><p>{lang === 'en' ? 'This news is limited to the allowed levels.' : '이 뉴스는 볼 수 있는 등급만 엽니다.'}</p></div>

  return (
    <div className="pc-news-page mx-auto max-w-4xl space-y-4">
      <h1 className="rounded-md bg-[#1b3033] px-5 py-4 text-2xl font-bold text-white shadow-none sm:px-6">{lang === 'en' ? 'Plastics news' : '플라스틱 뉴스'}</h1>
      {canEditNews && (
        <section className="space-y-6 rounded-md border border-[#d7ddd8] bg-[#f3f5f0]/95 p-4 shadow-none sm:p-6">
          <div>
            <h2 className="border-l-4 border-[#a24d36] pl-3 text-xl font-semibold text-[#1b3033]">{lang === 'en' ? 'News desk' : '뉴스 관리'}</h2>
            <p className="mt-1 text-sm text-[#596b61]">{lang === 'en' ? 'Choose a country, then a field. You can add, change, or remove a story.' : '국가와 산업 분야로 수집 기사를 확인하고 편집합니다.'}</p>
          </div>
          <div className="news-country-groups">
            <div className="min-w-0 rounded-md border border-[#d7ddd8] bg-white p-4 shadow-none">
              <p className="text-xs tracking-widest text-[#a24d36]">SUPPLY</p>
              <h3 className="mt-1 font-semibold text-[#1b3033]">{lang === 'en' ? 'Countries with materials and technology' : '주요 원료·기술 공급국'}</h3>
              <div className="news-country-grid mt-3">{supply.map(countryTile)}</div>
            </div>
            <div className="min-w-0 rounded-md border border-[#d7ddd8] bg-white p-4 shadow-none">
              <p className="text-xs tracking-widest text-[#a24d36]">GROWTH</p>
              <h3 className="mt-1 font-semibold text-[#1b3033]">{lang === 'en' ? 'Countries where processing is growing' : '주요 가공·성장 시장'}</h3>
              <div className="news-country-grid mt-3">{growing.map(countryTile)}</div>
            </div>
          </div>
          <div>
            <h3 className="mb-3 border-l-4 border-[#a24d36] pl-2 font-semibold text-[#1b3033]">{country}{lang === 'en' ? ' fields' : '의 분야'}</h3>
            <div className="flex flex-wrap gap-2">
              {topicNames.map((name) => {
                const count = adminRows.filter((row) => row.country === country && row.topic === name).length
                const on = topic === name
                return (
                  <button type="button" key={name} onClick={() => { setTopic(name); setPage(1) }} className="min-h-9 rounded-md border px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a24d36]" style={on ? { background: '#1b3033', color: '#fff', borderColor: '#1b3033' } : { background: '#fff', borderColor: '#c5d0c8' }}>
                    {name} {count}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="min-w-0 rounded-md border border-[#d7ddd8] bg-white p-5 shadow-none">
            <p className="text-xs text-[#a24d36]">{country} · {topic}</p>
            <h3 className="mt-1 text-lg font-semibold text-[#1b3033]">{lang === 'en' ? 'News to read' : '수집 기사'} <span className="text-sm font-normal text-[#596b61]">{lang === 'en' ? 'Saved' : '저장'} {picked.length}</span></h3>
            {shown.length === 0 && <p className="text-sm mt-4">{lang === 'en' ? 'Nothing in this field yet.' : '이 칸에는 아직 없습니다.'}</p>}
            <div className="mt-4 divide-y divide-[#e0e5de]">
              {shown.map((row, rowIndex) => (
                <div key={row.id} className="min-w-0 py-4">
                  <a href={'/news/' + row.id} className="break-words text-base font-semibold leading-7 text-[#1b3033] hover:underline focus-visible:outline-2 focus-visible:outline-[#a24d36]">{(page - 1) * pageSize + rowIndex + 1}. {label(row)}</a>
                  <p className="text-xs text-[#596b61] mt-1">{lang === 'en' ? 'Stored ' : '저장 '} {row.published_on} · {row.source_name || (lang === 'en' ? 'No source' : '출처 없음')}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-2">
                    {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="rounded px-2 py-1 text-xs font-medium text-[#a24d36] hover:bg-[#f3f5f0] focus-visible:outline-2 focus-visible:outline-[#a24d36]">{lang === 'en' ? 'Original' : '원문'}</a>}
                    <button type="button" onClick={() => beginEdit(row)} className="rounded px-2 py-1 text-xs font-medium text-[#a24d36] hover:bg-[#f3f5f0] focus-visible:outline-2 focus-visible:outline-[#a24d36]">{lang === 'en' ? 'Edit' : '변경'}</button>
                    <button type="button" onClick={() => remove(row.id)} className="ml-2 rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700">{lang === 'en' ? 'Delete' : '삭제'}</button>
                  </p>
                </div>
              ))}
            </div>
            <PlasticPages page={page} total={picked.length} onChange={setPage} />
          </div>
          {loose.length > 0 && (
            <div>
              <h3 className="mb-2 border-l-4 border-[#a24d36] pl-2 font-semibold text-[#1b3033]">{lang === 'en' ? 'Earlier news without a country or field' : '나라·분야가 없는 이전 뉴스'}</h3>
              {loose.slice(0, 20).map((row) => (
                <p key={row.id} className="break-words border-b border-[#e0e5de] py-2 text-sm">
                  <a href={'/news/' + row.id} className="min-w-0 break-words font-medium text-[#1b3033] hover:underline focus-visible:outline-2 focus-visible:outline-[#a24d36]">{label(row)}</a>
                  <button type="button" onClick={() => beginEdit(row)} className="ml-2 text-xs text-[#a24d36]">{lang === 'en' ? 'Edit' : '변경'}</button>
                  <button type="button" onClick={() => remove(row.id)} className="ml-2 text-xs text-red-600">{lang === 'en' ? 'Delete' : '삭제'}</button>
                </p>
              ))}
            </div>
          )}
          <form onSubmit={async (event) => { event.preventDefault(); const error = await save('admin', adminDraft); setAdminMessage(error || (editingId ? (lang === 'en' ? 'Updated.' : '뉴스를 고쳤습니다.') : (lang === 'en' ? 'Saved.' : '뉴스를 올렸습니다.'))); if (!error) setAdminDraft(empty) }} className="space-y-3 rounded-md border border-[#d7ddd8] bg-white p-4 sm:p-5">
            <h3 className="font-semibold">{editingId ? (lang === 'en' ? 'Change this news' : '이 뉴스 변경') : (lang === 'en' ? 'Add news' : '뉴스 추가')}</h3>
            {fields(adminDraft, setAdminDraft)}
            {adminMessage && <p className="text-sm">{adminMessage}</p>}
            <div className="flex gap-3">
              <button className="rounded-sm bg-[#1b3033] px-5 py-2.5 font-semibold text-white transition hover:bg-[#324a49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a24d36]">{editingId ? (lang === 'en' ? 'Save change' : '변경 저장') : (lang === 'en' ? 'Add news' : '뉴스 올리기')}</button>
              {editingId && <button type="button" onClick={() => { setEditingId(''); setAdminDraft(empty) }} className="text-sm">{lang === 'en' ? 'Cancel' : '취소'}</button>}
            </div>
          </form>
        </section>
      )}

      <section className="space-y-4 rounded-md border border-[#d7ddd8] bg-white/95 p-5 shadow-none sm:p-6">
        <h2 className="border-l-4 border-[#a24d36] pl-2 text-lg font-semibold text-[#1b3033]">{lang === 'en' ? 'News posted by experts' : '전문가가 올린 뉴스'}</h2>
        {expertNews.map((row) => (
          <div key={row.id} className="flex flex-col gap-2 border-b border-[#e0e5de] py-3 text-sm sm:flex-row sm:justify-between sm:gap-4">
            <a href={'/news/' + row.id} className="min-w-0 break-words font-medium text-[#1b3033] hover:underline focus-visible:outline-2 focus-visible:outline-[#a24d36]">{label(row)}</a>
            <span className="shrink-0">{row.published_on}{canEditNews && <button type="button" onClick={() => remove(row.id)} className="ml-2 rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700">{lang === 'en' ? 'Delete' : '삭제'}</button>}</span>
          </div>
        ))}
        {expertNews.length === 0 && <p className="text-sm">{lang === 'en' ? 'None yet.' : '아직 없습니다.'}</p>}
        {(isExpert || canEditNews) && (
          <form onSubmit={async (event) => { event.preventDefault(); const error = await save('expert', expertDraft); setExpertMessage(error || (lang === 'en' ? 'Posted.' : '전문가 뉴스로 올렸습니다.')); if (!error) setExpertDraft(empty) }} className="space-y-3 border-t border-[#e0e5de] pt-4">
            <h3 className="font-semibold">{lang === 'en' ? 'Post expert news' : '전문가 뉴스 올리기'}</h3>
            {fields(expertDraft, setExpertDraft)}
            {expertMessage && <p className="text-sm">{expertMessage}</p>}
            <button className="rounded-sm bg-[#1b3033] px-5 py-2.5 font-semibold text-white transition hover:bg-[#324a49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a24d36]">{lang === 'en' ? 'Post expert news' : '전문가 뉴스 올리기'}</button>
          </form>
        )}
      </section>
    </div>
  )
}
