'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Expert = { id: string; nickname: string | null; company_name: string | null; job_title: string | null; expertise: string | null }

export default function ExpertsPage() {
  const [rows, setRows] = useState<Expert[]>([])
  const [isExpert, setIsExpert] = useState(false)
  const [text, setText] = useState('')
  const [show, setShow] = useState(false)
  const [message, setMessage] = useState('')

  const load = async () => {
    const supabase = createClient()
    const { data } = await supabase.from('profiles').select('id, nickname, company_name, job_title, expertise').eq('show_as_expert', true).eq('member_level', 'expert')
    setRows(data || [])
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return
    const { data: me } = await supabase.from('profiles').select('member_level, is_admin, expertise, show_as_expert').eq('id', auth.user.id).single()
    if (me?.member_level === 'expert' || me?.is_admin) {
      setIsExpert(true)
      setText(me.expertise || '')
      setShow(!!me.show_as_expert)
    }
  }

  useEffect(() => { load() }, [])

  const save = async () => {
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return
    const { error } = await supabase.from('profiles').update({ expertise: text, show_as_expert: show }).eq('id', auth.user.id)
    setMessage(error ? error.message : '소개를 저장했습니다.')
    load()
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">전문가 소개</h1>
      <p className="text-sm">기술 내용을 보내 소개를 원한 전문가만 올립니다.</p>
      {rows.length === 0 && <p className="card p-6">아직 소개를 올린 전문가가 없습니다.</p>}
      {rows.map((row) => (
        <article key={row.id} className="card p-6">
          <h2 className="text-xl font-semibold">{row.nickname || '전문가'}</h2>
          <p className="text-sm text-[var(--foreground)]/70">{[row.company_name, row.job_title].filter(Boolean).join(' · ')}</p>
          <p className="mt-3 whitespace-pre-wrap leading-7">{row.expertise}</p>
        </article>
      ))}
      {isExpert && (
        <form className="card p-6 space-y-3" onSubmit={(e) => { e.preventDefault(); save() }}>
          <h2 className="font-semibold">내 소개 올리기</h2>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="w-full px-3 py-2 border rounded-lg" placeholder="맡은 기술, 소재, 경력처럼 다른 회원이 읽을 내용을 적어 주세요." />
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />소개 페이지에 올리겠습니다.</label>
          {message && <p className="text-sm">{message}</p>}
          <button className="btn-primary" style={{ color: '#fff' }}>저장</button>
        </form>
      )}
    </div>
  )
}
