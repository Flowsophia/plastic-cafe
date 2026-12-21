'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Row = { id: string; kind: string; name_initial: string; phone_last4: string; created_at: string }
type Reply = { id: string; author_role: string; author_name: string; body: string; created_at: string }
type Detail = { id: string; kind: string; name: string; phone: string; email: string; company: string | null; body: string; created_at: string; replies: Reply[] }
const kinds = [
  { id: 'material', name: '자료요청' },
  { id: 'education', name: '교육요청' },
  { id: 'consulting', name: '컨설팅 요청' },
  { id: 'tech', name: '기술문의' },
  { id: 'other', name: '기타' },
]
const kindName = (id: string) => kinds.find((item) => item.id === id)?.name || '문의'
const roleName = (id: string) => id === 'owner' ? '운영자' : id === 'manager' ? '매니저' : id === 'staff' ? '스태프' : '문의자'
const size = 20

export default function InquiryPage() {
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [rows, setRows] = useState<Row[]>([])
  const [team, setTeam] = useState(false)
  const [writing, setWriting] = useState(false)
  const [form, setForm] = useState({ kind: 'tech', name: '', phone: '', email: '', company: '', body: '', password: '' })
  const [openId, setOpenId] = useState('')
  const [password, setPassword] = useState('')
  const [detail, setDetail] = useState<Detail | null>(null)
  const [reply, setReply] = useState('')
  const [message, setMessage] = useState('')
  const field = 'w-full px-3 py-2 border border-[#eadfD2] rounded-xl bg-white text-sm'

  const loadList = async (next = page) => {
    const supabase = createClient()
    const { data, error } = await supabase.rpc('list_inquiries', { p_page: next })
    if (error) return setMessage(error.message)
    setRows((data?.rows || []) as Row[])
    setTotal(data?.total || 0)
  }

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      const { data: profile } = await supabase.from('profiles').select('is_admin, member_level, approved').eq('id', data.user.id).single()
      const owner = !!profile?.is_admin && profile?.member_level !== 'manager' && profile?.member_level !== 'staff'
      const live = !!profile?.approved && (profile?.member_level === 'manager' || profile?.member_level === 'staff')
      setTeam(owner || live)
    })
    loadList(1)
  }, [])

  const create = async () => {
    const supabase = createClient()
    const { error } = await supabase.rpc('create_inquiry', {
      p_kind: form.kind, p_name: form.name, p_phone: form.phone, p_email: form.email,
      p_company: form.company, p_body: form.body, p_password: form.password,
    })
    if (error) return setMessage(error.message)
    setMessage('문의를 저장했습니다. 날짜와 시간은 자동으로 들어갔습니다. 비밀번호로 나중에 다시 열 수 있습니다.')
    setForm({ kind: 'tech', name: '', phone: '', email: '', company: '', body: '', password: '' })
    setWriting(false)
    setPage(1)
    loadList(1)
  }

  const open = async (id: string, secret: string) => {
    const supabase = createClient()
    const { data, error } = await supabase.rpc('open_inquiry', { p_id: id, p_password: secret })
    if (error) return setMessage(error.message)
    setDetail(data as Detail)
    setOpenId(id)
    setMessage('')
  }

  const sendReply = async () => {
    const supabase = createClient()
    const { error } = await supabase.rpc('reply_inquiry', { p_id: openId, p_password: password, p_body: reply })
    if (error) return setMessage(error.message)
    setReply('')
    open(openId, password)
  }

  const pages = Math.max(1, Math.ceil(total / size))

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">문의</h1>
        <button type="button" onClick={() => setWriting((prev) => !prev)} className="btn-primary" style={{ color: '#fff' }}>{writing ? '닫기' : '문의하기'}</button>
      </div>
      <p className="text-sm">가입하지 않아도 자료, 교육, 컨설팅, 기술 문의를 남길 수 있습니다. 다른 사람에게는 이름 첫 글자와 전화번호 끝 네 자리만 보입니다. 내용과 이메일은 보이지 않습니다.</p>
      {message && <p className="text-sm text-[#8a5a32]">{message}</p>}

      {writing && (
        <form onSubmit={(event) => { event.preventDefault(); create() }} className="card p-5 space-y-3">
          <label className="text-xs">어떤 부분
            <select value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value })} className={field}>
              {kinds.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="이름" className={field} required />
          <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="전화번호" className={field} required />
          <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="이메일" className={field} required />
          <input value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} placeholder="회사, 없으면 개인" className={field} />
          <textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} placeholder="문의 내용" rows={6} className={field} required />
          <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="나중에 열 비밀번호, 4자 이상" className={field} required minLength={4} />
          <p className="text-xs text-[#6d5848]">날짜와 시간은 저장할 때 자동으로 들어갑니다. 비밀번호를 잊으면 내용과 답변을 다시 열 수 없습니다.</p>
          <button className="btn-primary" style={{ color: '#fff' }}>문의 저장</button>
        </form>
      )}

      <section className="card p-5">
        <h2 className="font-semibold mb-3">접수된 문의 {total}건</h2>
        {rows.map((row) => (
          <button type="button" key={row.id} onClick={() => { setOpenId(row.id); setDetail(null); setPassword(''); if (team) open(row.id, '') }} className="w-full text-left py-3 border-b border-[#f0e6da]">
            <span className="text-sm font-medium">{kindName(row.kind)} · {row.name_initial}** · 전화 끝 {row.phone_last4 || '----'}</span>
            <span className="block text-xs text-[#6d5848]">{new Date(row.created_at).toLocaleString('ko-KR')}</span>
          </button>
        ))}
        {rows.length === 0 && <p className="text-sm">아직 문의가 없습니다.</p>}
        {pages > 1 && (
          <div className="flex flex-wrap justify-center gap-2 pt-4">
            {page > 1 && <button type="button" onClick={() => { setPage(page - 1); loadList(page - 1) }} className="text-sm">이전</button>}
            {Array.from({ length: pages }, (_, index) => index + 1).slice(Math.max(0, page - 5), Math.max(0, page - 5) + 10).map((number) => (
              <button type="button" key={number} onClick={() => { setPage(number); loadList(number) }} className="w-8 h-8 rounded-full text-sm" style={{ background: number === page ? '#8a5a32' : '#fff', color: number === page ? '#fff' : '#3b2a1d', border: '1px solid #eadfD2' }}>{number}</button>
            ))}
            {page < pages && <button type="button" onClick={() => { setPage(page + 1); loadList(page + 1) }} className="text-sm">다음</button>}
          </div>
        )}
      </section>

      {openId && (
        <section className="card p-5 space-y-3">
          <h2 className="font-semibold">문의 창</h2>
          {!detail && !team && (
            <form onSubmit={(event) => { event.preventDefault(); open(openId, password) }} className="space-y-3">
              <p className="text-sm">내용을 보려면 문의할 때 적은 비밀번호를 입력하세요.</p>
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className={field} placeholder="비밀번호" required />
              <button className="btn-primary" style={{ color: '#fff' }}>열기</button>
            </form>
          )}
          {detail && (
            <>
              <p className="text-sm">{kindName(detail.kind)} · {new Date(detail.created_at).toLocaleString('ko-KR')}</p>
              <p className="text-sm">{detail.name} · {detail.company || '개인'} · {detail.phone} · {detail.email}</p>
              <p className="whitespace-pre-wrap leading-7">{detail.body}</p>
              <div className="space-y-3 border-t border-[#f0e6da] pt-3">
                {(detail.replies || []).map((item) => (
                  <article key={item.id}>
                    <p className="text-xs text-[#6d5848]">{roleName(item.author_role)} · {item.author_name} · {new Date(item.created_at).toLocaleString('ko-KR')}</p>
                    <p className="whitespace-pre-wrap text-sm">{item.body}</p>
                  </article>
                ))}
                {(detail.replies || []).length === 0 && <p className="text-sm">아직 답변이 없습니다.</p>}
              </div>
              <textarea value={reply} onChange={(event) => setReply(event.target.value)} rows={4} className={field} placeholder="답변 또는 추가 문의" />
              <button type="button" onClick={sendReply} className="btn-primary" style={{ color: '#fff' }}>답변 저장</button>
            </>
          )}
        </section>
      )}
    </div>
  )
}
