'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const papers = [
  ['Polymers', '공개 논문. 합성, 가공, 재활용', 'https://www.mdpi.com/journal/polymers'],
  ['Polymer', '엘스비어 고분자 논문', 'https://www.sciencedirect.com/journal/polymer'],
  ['European Polymer Journal', '유럽 고분자 논문', 'https://www.sciencedirect.com/journal/european-polymer-journal'],
  ['Macromolecules', '미국화학회 고분자', 'https://pubs.acs.org/journal/mamobx'],
  ['Journal of Applied Polymer Science', '응용 고분자', 'https://onlinelibrary.wiley.com/journal/10974628'],
  ['Polymer Chemistry', '영국왕립화학회', 'https://pubs.rsc.org/en/journals/journal/py'],
  ['Express Polymer Letters', '공개 접근 논문', 'https://www.expresspolymlett.com/'],
  ['Polymer Degradation and Stability', '분해와 안정성', 'https://www.sciencedirect.com/journal/polymer-degradation-and-stability'],
  ['Google Scholar', '고분자 논문 검색', 'https://scholar.google.com/'],
]

type Hit = { title: string; year: string; journal: string; authors: string; abstract: string; url: string }

export default function PapersPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [all, setAll] = useState('')
  const [words, setWords] = useState<Record<string, string>>({})
  const [hits, setHits] = useState<Hit[]>([])
  const [note, setNote] = useState('')
  const [where, setWhere] = useState('')

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setAllowed(false)
      const { data: profile } = await supabase.from('profiles').select('approved, is_admin').eq('id', data.user.id).single()
      setAllowed(!!profile?.is_admin || !!profile?.approved)
    })
  }, [])

  const find = async (query: string, source?: string) => {
    const word = query.trim()
    if (!word) return
    setNote('찾는 중입니다.')
    setHits([])
    setWhere(source || '전체')
    const params = new URLSearchParams({ q: word })
    if (source && source !== 'Google Scholar') params.set('source', source)
    const res = await fetch('/api/paper-search?' + params)
    const json = await res.json()
    setHits(json.items || [])
    setNote(json.note || '')
  }

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8 max-w-xl mx-auto"><h1 className="text-2xl font-bold mb-3">논문</h1><p>승인된 학생부터 볼 수 있습니다.</p></div>

  return (
    <div className="max-w-3xl mx-auto space-y-3">
      <h1 className="text-2xl font-bold">플라스틱 논문</h1>
      <form onSubmit={(event) => { event.preventDefault(); find(all) }} className="card p-4 space-y-2">
        <label className="block text-sm font-semibold">전체 논문 검색</label>
        <div className="flex gap-2">
          <input value={all} onChange={(e) => setAll(e.target.value)} placeholder="예: 압출코팅" className="flex-1 px-3 py-2 border border-[var(--border)] rounded-lg bg-white" />
          <button className="btn-primary" style={{ color: '#fff' }}>전체 검색</button>
        </div>
      </form>

      {(note || hits.length > 0) && (
        <section className="card p-4 space-y-3">
          <h2 className="font-semibold">{where} 검색 결과</h2>
          {note && <p className="text-sm">{note}</p>}
          {hits.map((item) => (
            <article key={item.url || item.title} className="border-t border-[var(--border)] pt-3">
              <a href={item.url} target="_blank" rel="noreferrer" className="font-semibold hover:text-[var(--accent)]">{item.title}</a>
              <p className="text-xs text-[var(--foreground)]/60 mt-1">{item.year} · {item.journal}{item.authors ? ` · ${item.authors}` : ''}</p>
              {item.abstract && <p className="text-sm mt-2 leading-6">{item.abstract}</p>}
            </article>
          ))}
        </section>
      )}

      {papers.map(([name, desc, home]) => (
        <form key={name} onSubmit={(event) => { event.preventDefault(); find(words[name] || '', name) }} className="card p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <a href={home} target="_blank" rel="noreferrer">
            <strong>{name}</strong>
            <span className="block text-sm text-[var(--foreground)]/70">{desc}</span>
          </a>
          <div className="flex gap-2">
            <input value={words[name] || ''} onChange={(e) => setWords((prev) => ({ ...prev, [name]: e.target.value }))} placeholder="예: 압출" className="w-36 px-3 py-2 border border-[var(--border)] rounded-lg bg-white" />
            <button className="btn-primary" style={{ color: '#fff' }}>검색</button>
          </div>
        </form>
      ))}
    </div>
  )
}
