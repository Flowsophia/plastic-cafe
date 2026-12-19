'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const papers = [
  { name: 'Polymers', note: '공개 논문. 합성, 가공, 재활용', home: 'https://www.mdpi.com/journal/polymers', search: (q: string) => `https://www.mdpi.com/search?q=${q}&journal=polymers` },
  { name: 'Polymer', note: '엘스비어 고분자 논문', home: 'https://www.sciencedirect.com/journal/polymer', search: (q: string) => `https://www.sciencedirect.com/search?qs=${q}&pub=Polymer` },
  { name: 'European Polymer Journal', note: '유럽 고분자 논문', home: 'https://www.sciencedirect.com/journal/european-polymer-journal', search: (q: string) => `https://www.sciencedirect.com/search?qs=${q}&pub=${encodeURIComponent('European Polymer Journal')}` },
  { name: 'Macromolecules', note: '미국화학회 고분자', home: 'https://pubs.acs.org/journal/mamobx', search: (q: string) => `https://pubs.acs.org/action/doSearch?field1=AllField&text1=${q}&SeriesKey=mamobx` },
  { name: 'Journal of Applied Polymer Science', note: '응용 고분자', home: 'https://onlinelibrary.wiley.com/journal/10974628', search: (q: string) => `https://onlinelibrary.wiley.com/action/doSearch?AllField=${q}&SeriesKey=app` },
  { name: 'Polymer Chemistry', note: '영국왕립화학회', home: 'https://pubs.rsc.org/en/journals/journal/py', search: (q: string) => `https://pubs.rsc.org/en/results?searchtext=${q}` },
  { name: 'Express Polymer Letters', note: '공개 접근 논문', home: 'https://www.expresspolymlett.com/', search: (q: string) => `https://scholar.google.com/scholar?q=${q}+source:%22Express+Polymer+Letters%22` },
  { name: 'Polymer Degradation and Stability', note: '분해와 안정성', home: 'https://www.sciencedirect.com/journal/polymer-degradation-and-stability', search: (q: string) => `https://www.sciencedirect.com/search?qs=${q}&pub=${encodeURIComponent('Polymer Degradation and Stability')}` },
  { name: 'Google Scholar', note: '고분자 논문 검색', home: 'https://scholar.google.com/scholar?q=polymer+plastics', search: (q: string) => `https://scholar.google.com/scholar?q=${q}` },
]

export default function PapersPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [all, setAll] = useState('')
  const [words, setWords] = useState<Record<string, string>>({})

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setAllowed(false)
      const { data: profile } = await supabase.from('profiles').select('approved, is_admin').eq('id', data.user.id).single()
      setAllowed(!!profile?.is_admin || !!profile?.approved)
    })
  }, [])

  const openAll = (event: React.FormEvent) => {
    event.preventDefault()
    const q = encodeURIComponent(all.trim() || 'polymer plastics')
    window.open('https://scholar.google.com/scholar?q=' + q, '_blank', 'noopener,noreferrer')
  }

  const openOne = (event: React.FormEvent, name: string) => {
    event.preventDefault()
    const item = papers.find((paper) => paper.name === name)
    if (!item) return
    const word = (words[name] || '').trim()
    const url = word ? item.search(encodeURIComponent(word)) : item.home
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8 max-w-xl mx-auto"><h1 className="text-2xl font-bold mb-3">논문</h1><p>승인된 학생부터 볼 수 있습니다.</p></div>

  return (
    <div className="max-w-3xl mx-auto space-y-3">
      <h1 className="text-2xl font-bold">플라스틱 논문</h1>
      <form onSubmit={openAll} className="card p-4 space-y-2">
        <label className="block text-sm font-semibold">전체 논문 검색</label>
        <div className="flex gap-2">
          <input value={all} onChange={(e) => setAll(e.target.value)} placeholder="예: extrusion coating" className="flex-1 px-3 py-2 border border-[var(--border)] rounded-lg bg-white" />
          <button className="btn-primary" style={{ color: '#fff' }}>전체 검색</button>
        </div>
        <p className="text-xs text-[var(--foreground)]/60">모든 학술지를 한꺼번에 Google Scholar에서 찾습니다.</p>
      </form>
      {papers.map((item) => (
        <form key={item.name} onSubmit={(event) => openOne(event, item.name)} className="card p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <a href={item.home} target="_blank" rel="noreferrer" className="min-w-0">
            <strong>{item.name}</strong>
            <span className="block text-sm text-[var(--foreground)]/70">{item.note}</span>
          </a>
          <div className="flex gap-2">
            <input value={words[item.name] || ''} onChange={(e) => setWords((prev) => ({ ...prev, [item.name]: e.target.value }))} placeholder="이 학술지에서" className="w-40 px-3 py-2 border border-[var(--border)] rounded-lg bg-white" />
            <button className="btn-primary" style={{ color: '#fff' }}>검색</button>
          </div>
        </form>
      ))}
    </div>
  )
}
