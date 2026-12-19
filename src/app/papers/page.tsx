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
  ['Google Scholar', '고분자 논문 검색', 'https://scholar.google.com/scholar?q=polymer+plastics'],
]

export default function PapersPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setAllowed(false)
      const { data: profile } = await supabase.from('profiles').select('approved, is_admin').eq('id', data.user.id).single()
      setAllowed(!!profile?.is_admin || !!profile?.approved)
    })
  }, [])

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8 max-w-xl mx-auto"><h1 className="text-2xl font-bold mb-3">논문</h1><p>승인된 학생부터 볼 수 있습니다.</p></div>

  return (
    <div className="max-w-3xl mx-auto space-y-3">
      <h1 className="text-2xl font-bold">플라스틱 논문</h1>
      <p className="text-sm">학생 이상이 세계 논문 사이트로 바로 갈 수 있습니다.</p>
      {papers.map(([name, note, href]) => (
        <a key={href} href={href} target="_blank" rel="noreferrer" className="card p-4 block hover:shadow-md">
          <strong>{name}</strong>
          <span className="block text-sm text-[var(--foreground)]/70">{note}</span>
        </a>
      ))}
    </div>
  )
}
