'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/lib/i18n'
import { PAGE_SIZE, previewNote, safeSource } from '@/lib/news-editorial'

type Digest = { id: string; title: string; title_ko?: string | null; summary: string; published_on: string; source_name: string | null; source_url?: string | null; audience: string | null; country?: string | null; topic?: string | null }
type Draft = { title: string; sourceName: string; sourceUrl: string; summary: string }
const empty: Draft = { title: '', sourceName: '', sourceUrl: '', summary: '' }
const pageSize = PAGE_SIZE
const supply = ['미국', '독일', '일본', '한국', '중국', '사우디아라비아', '벨기에', '프랑스', '이탈리아', '대만']
const growing = ['베트남', '인도', '인도네시아', '태국', '멕시코', '튀르키예', '폴란드', '브라질', '이집트', '방글라데시']
const topicNames = ['원료', '시장', '필름', '연포장', '전자소재', '메디칼', '광학소재', '에너지', '자동차', '건축', '전기요금', '투자']

function PlasticPages({ page, total, onChange }: { page: number; total: number; onChange: (next: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return <nav className="pc-reader-pagination" aria-label="뉴스 페이지">
    <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>‹ 이전</button>
    <span aria-live="polite">{total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize,total)} / {total}건 · {page}/{pages}</span>
    <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)}>다음 ›</button>
  </nav>
}

export default function NewsPage() {
  const { lang } = useI18n()
  const [ready, setReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isManager, setIsManager] = useState(false)
  const [isStaff, setIsStaff] = useState(false)
  const [isExpert, setIsExpert] = useState(false)
  const [rows, setRows] = useState<Digest[]>([])
  const [country, setCountry] = useState('')
  const [topic, setTopic] = useState('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState<'collected' | 'expert' | 'earlier'>('collected')
  const [expanded, setExpanded] = useState(false)
  const [loadError, setLoadError] = useState(false)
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
    // Supabase REST may cap a single result. Read batches so page navigation
    // does not silently stop at the first 1,000. Existing access checks are unchanged.
    const all: Digest[] = []
    for (let start=0;;start+=500) {
      const {data:news,error}=await supabase.from('news_digests').select('id, title, title_ko, summary, published_on, source_name, source_url, audience, country, topic').order('published_on',{ascending:false}).order('id',{ascending:true}).range(start,start+499)
      if(error){setLoadError(true);setRows([]);return}
      const chunk=(news||[]) as Digest[]
      all.push(...chunk)
      if(chunk.length<500)break
    }
    setLoadError(false)
    setRows([...new Map(all.map(row=>[row.id,row])).values()])
  }

  useEffect(() => { load().catch(() => setLoadError(true)).finally(() => setReady(true)) }, [])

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
    const text = lang === 'en' ? row.title : row.title_ko && /[가-힣]/.test(row.title_ko) ? row.title_ko : row.title
    const suffix = row.source_name ? ' - ' + row.source_name : ''
    return suffix && text.endsWith(suffix) ? text.slice(0, -suffix.length) : text
  }

  const field = 'w-full rounded-sm border border-[#c5d0c8] bg-white px-3 py-2.5 text-sm text-[#1b3033] placeholder:text-[#65756a] focus-visible:outline-2 focus-visible:outline-[#a24d36]'
  const canEditNews = isAdmin || isManager || isStaff
  const adminRows = rows.filter((row) => row.audience !== 'expert')
  const expertNews = rows.filter((row) => row.audience === 'expert')
  const loose = adminRows.filter((row) => !row.country || !topicNames.includes(row.topic || ''))
  const activeView = canEditNews ? view : 'expert'
  const sourceRows = activeView === 'expert' ? expertNews : activeView === 'earlier' ? loose : adminRows
  const picked = sourceRows.filter(row => (!country || row.country === country) && (!topic || row.topic === topic)).sort((a,b) => {
    const aRelated = a.summary?.startsWith('세계 동향') ? 1 : 0
    const bRelated = b.summary?.startsWith('세계 동향') ? 1 : 0
    return aRelated-bRelated || (b.published_on || '').localeCompare(a.published_on || '') || a.id.localeCompare(b.id)
  })
  const currentPage = Math.min(page, Math.max(1, Math.ceil(picked.length/pageSize)))
  const shown = picked.slice((currentPage-1)*pageSize,currentPage*pageSize)
  const chooseView = (next: typeof view) => { setView(next); setCountry(''); setTopic(''); setPage(1) }

  const fields = (draft: Draft, setDraft: (next: Draft) => void) => (
    <>
      <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder={lang === 'en' ? 'Title' : '제목'} className={field} required />
      <input value={draft.sourceName} onChange={(e) => setDraft({ ...draft, sourceName: e.target.value })} placeholder={lang === 'en' ? 'Source name' : '출처 이름'} className={field} />
      <input value={draft.sourceUrl} onChange={(e) => setDraft({ ...draft, sourceUrl: e.target.value })} placeholder="https://" className={field} />
      <button type="button" className="text-sm underline text-[#a24d36]" disabled={!!draft.summary.trim()} onClick={()=>setDraft({...draft,summary:'핵심 요약: \n기사 해설: \n배경: \n원인: \n향후 가능성: \n관련 분야: \n참고·추천 도서: '})}>전문 해설 작성 서식 넣기</button>
      <textarea value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} placeholder={lang === 'en' ? 'Your own note. Do not paste a translation of the article.' : '직접 작성한 메모. 항목별로 핵심 요약: / 기사 해설: / 배경: / 원인: / 향후 가능성: / 관련 분야: / 참고·추천 도서: 를 새 줄에 입력하세요.'} rows={4} className={field} required />
    </>
  )

  if (!ready) return <p className="text-center py-10">{lang === 'en' ? 'Loading...' : '확인 중...'}</p>
  if (!canEditNews && !isExpert) return <div className="mx-auto max-w-xl rounded-md border border-[#d7ddd8] bg-white/95 p-8 shadow-none"><h1 className="text-2xl font-bold mb-3">{lang === 'en' ? 'Plastics news' : '플라스틱 뉴스'}</h1><p>{lang === 'en' ? 'This news is limited to the allowed levels.' : '이 뉴스는 볼 수 있는 등급만 엽니다.'}</p></div>

  return (
    <div className="pc-news-page pc-reader mx-auto max-w-4xl">
      <div className="pc-reader-heading"><h1>{lang === 'en' ? 'Plastics news' : '플라스틱 뉴스'}</h1><button type="button" onClick={() => setExpanded(!expanded)} aria-pressed={expanded}>{expanded ? '한눈에 보기' : '크게 보기'}</button></div>
      {canEditNews && <nav className="pc-reader-tabs" aria-label="뉴스 유형">
        {([['collected','수집 뉴스'],['expert','전문가 뉴스'],['earlier','이전 뉴스']] as const).map(([key,name]) => <button type="button" key={key} onClick={() => chooseView(key)} aria-pressed={activeView===key}>{name}</button>)}
      </nav>}
      <div className="pc-reader-filters">
        <label><span className="sr-only">국가</span><select value={country} onChange={e=>{setCountry(e.target.value);setPage(1)}}><option value="">전체 국가</option>{[...supply,...growing].map(x=><option key={x}>{x}</option>)}</select></label>
        <label><span className="sr-only">산업 분야</span><select value={topic} onChange={e=>{setTopic(e.target.value);setPage(1)}}><option value="">전체 분야</option>{topicNames.map(x=><option key={x}>{x}</option>)}</select></label>
        <span className="pc-reader-count">{picked.length}건</span>
      </div>
      {loadError ? <p role="alert" className="pc-reader-empty">뉴스를 불러오지 못했습니다. 다시 시도해 주세요.</p> : shown.length===0 ? <p className="pc-reader-empty">해당하는 뉴스가 없습니다.</p> : <div className={'pc-reader-grid'+(expanded?' pc-reader-expanded':'')} aria-label="뉴스 목록">
        {shown.map((row,i)=>{
          const note=previewNote(row.summary,lang!=='en')
          const source=safeSource(row.source_url)
          return <article key={row.id} className="pc-reader-item" data-news-id={row.id}>
            <a href={'/news/'+row.id} className="pc-reader-card" aria-label={label(row)}>
              <div className="pc-reader-meta">{(currentPage-1)*pageSize+i+1}. {row.country||'—'} · {row.topic||'—'}</div>
              <h2>{label(row)}</h2>
              <p className={note.pending?'pc-reader-pending':''}>{note.text}</p>
            </a>
            <div className="pc-reader-tools">
              <span>{row.published_on} · {row.source_name||'출처 없음'}</span>
              {source&&<a href={source} target="_blank" rel="noreferrer">원문</a>}
              {canEditNews&&<button type="button" onClick={()=>beginEdit(row)}>변경</button>}
              {canEditNews&&<button type="button" onClick={()=>{if(window.confirm('이 뉴스를 삭제하시겠습니까?'))remove(row.id)}}>삭제</button>}
            </div>
          </article>
        })}
      </div>}
      <PlasticPages page={currentPage} total={picked.length} onChange={setPage}/>
      {canEditNews && <details className="pc-reader-admin" open={editingId ? true : undefined}><summary>뉴스 관리 · 추가 및 편집</summary>
          <form onSubmit={async (event) => { event.preventDefault(); const error = await save('admin', adminDraft); setAdminMessage(error || (editingId ? (lang === 'en' ? 'Updated.' : '뉴스를 고쳤습니다.') : (lang === 'en' ? 'Saved.' : '뉴스를 올렸습니다.'))); if (!error) setAdminDraft(empty) }} className="space-y-3 rounded-md border border-[#d7ddd8] bg-white p-4 sm:p-5">
            <h3 className="font-semibold">{editingId ? (lang === 'en' ? 'Change this news' : '이 뉴스 변경') : (lang === 'en' ? 'Add news' : '뉴스 추가')}</h3>
            {fields(adminDraft, setAdminDraft)}
            {adminMessage && <p className="text-sm">{adminMessage}</p>}
            <div className="flex gap-3">
              <button className="rounded-sm bg-[#1b3033] px-5 py-2.5 font-semibold text-white transition hover:bg-[#324a49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a24d36]">{editingId ? (lang === 'en' ? 'Save change' : '변경 저장') : (lang === 'en' ? 'Add news' : '뉴스 올리기')}</button>
              {editingId && <button type="button" onClick={() => { setEditingId(''); setAdminDraft(empty) }} className="text-sm">{lang === 'en' ? 'Cancel' : '취소'}</button>}
            </div>
          </form>
      </details>}
      {(isExpert || canEditNews) && <details className="pc-reader-admin"><summary>전문가 뉴스 작성</summary>
          <form onSubmit={async (event) => { event.preventDefault(); const error = await save('expert', expertDraft); setExpertMessage(error || (lang === 'en' ? 'Posted.' : '전문가 뉴스로 올렸습니다.')); if (!error) setExpertDraft(empty) }} className="space-y-3 border-t border-[#e0e5de] pt-4">
            <h3 className="font-semibold">{lang === 'en' ? 'Post expert news' : '전문가 뉴스 올리기'}</h3>
            {fields(expertDraft, setExpertDraft)}
            {expertMessage && <p className="text-sm">{expertMessage}</p>}
            <button className="rounded-sm bg-[#1b3033] px-5 py-2.5 font-semibold text-white transition hover:bg-[#324a49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a24d36]">{lang === 'en' ? 'Post expert news' : '전문가 뉴스 올리기'}</button>
          </form>
      </details>}
    </div>
  )
}
