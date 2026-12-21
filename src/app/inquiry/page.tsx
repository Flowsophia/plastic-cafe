'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Row = { id: string; kind: string; name_initial: string; phone_last4: string; created_at: string }
type Reply = { id: string; author_role: string; author_name: string; body: string; created_at: string }
type Detail = { id: string; kind: string; name: string; phone: string; email: string; company: string | null; body: string; created_at: string; password_plain?: string | null; replies: Reply[] }
type Ban = { id: string; name: string | null; email: string | null; phone: string | null; reason: string; created_at: string }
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
  const [verified, setVerified] = useState(false)
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({ kind: 'tech', name: '', phone: '', email: '', company: '', body: '', password: '', code: '', last4: '' })
  const [openId, setOpenId] = useState('')
  const [password, setPassword] = useState('')
  const [detail, setDetail] = useState<Detail | null>(null)
  const [reply, setReply] = useState('')
  const [reason, setReason] = useState('')
  const [bans, setBans] = useState<Ban[]>([])
  const [message, setMessage] = useState('')
  const field = 'w-full mt-1 px-3 py-2 border border-[#eadfD2] rounded-xl bg-white text-sm'

  const loadList = async (next = page) => {
    const supabase = createClient()
    const { data, error } = await supabase.rpc('list_inquiries', { p_page: next })
    if (error) return setMessage(error.message)
    setRows((data?.rows || []) as Row[])
    setTotal(data?.total || 0)
  }
  const loadBans = async () => {
    const supabase = createClient()
    const { data } = await supabase.rpc('list_blacklist')
    if (Array.isArray(data)) setBans(data as Ban[])
  }

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      const { data: profile } = await supabase.from('profiles').select('is_admin, member_level, approved').eq('id', data.user.id).single()
      const owner = !!profile?.is_admin && profile?.member_level !== 'manager' && profile?.member_level !== 'staff'
      const live = !!profile?.approved && (profile?.member_level === 'manager' || profile?.member_level === 'staff')
      if (owner || live) { setTeam(true); loadBans() }
    })
    loadList(1)
  }, [])

  const sendCode = async () => {
    setMessage('')
    setSent(false)
    const response = await fetch('/api/inquiry-code', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: form.email, phone: form.phone }),
    })
    const json = await response.json().catch(() => ({}))
    if (!response.ok) return setMessage(json.error || '인증번호를 보내지 못했습니다.')
    setSent(true)
    setMessage('인증번호 6자리를 이메일로 보냈습니다. 메일함을 확인하고 아래 칸에 적으세요.')
  }
  const confirmCode = async () => {
    if (!sent) return setMessage('먼저 이메일로 인증번호 받기를 누르세요.')
    const supabase = createClient()
    const { error } = await supabase.rpc('confirm_inquiry_code', { p_email: form.email, p_phone: form.phone, p_code: form.code, p_last4: form.last4 })
    if (error) return setMessage(error.message)
    setVerified(true)
    setMessage('확인되었습니다. 이제 문의 내용을 적으세요.')
  }
  const create = async () => {
    const supabase = createClient()
    const { error } = await supabase.rpc('create_inquiry', {
      p_kind: form.kind, p_name: form.name, p_phone: form.phone, p_email: form.email,
      p_company: form.company, p_body: form.body, p_password: form.password,
    })
    if (error) return setMessage(error.message)
    setMessage('문의를 저장했습니다. 날짜와 시간은 자동으로 들어갔습니다.')
    setVerified(false)
    setSent(false)
    setForm({ kind: 'tech', name: '', phone: '', email: '', company: '', body: '', password: '', code: '', last4: '' })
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
  const ban = async () => {
    const supabase = createClient()
    const { error } = await supabase.rpc('add_blacklist', { p_inquiry: openId, p_reason: reason })
    if (error) return setMessage(error.message)
    setReason('')
    setMessage('블랙리스트에 올렸습니다. 이 연락처와 접속 주소는 사이트를 열 수 없습니다.')
    loadBans()
  }
  const lift = async (id: string) => {
    const supabase = createClient()
    const { error } = await supabase.rpc('remove_blacklist', { p_id: id })
    if (error) return setMessage(error.message)
    loadBans()
  }
  const pages = Math.max(1, Math.ceil(total / size))

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">문의</h1>
        <button type="button" onClick={() => setWriting((prev) => !prev)} className="btn-primary" style={{ color: '#fff' }}>{writing ? '닫기' : '문의하기'}</button>
      </div>
      <p className="text-sm">가입하지 않아도 문의할 수 있습니다. 목록에는 이름 첫 글자, 구분, 전화번호 끝 네 자리, 날짜만 보입니다. 내용, 이메일, 비밀번호는 다른 사람에게 보이지 않습니다.</p>
      <p className="text-sm">다른 사람을 비방하거나 허위 내용, 광고, 욕설을 적지 마세요. 그런 글은 블랙리스트에 이유와 함께 남습니다. 글을 쓴 사람은 불이익을 받으며, 그 이메일·전화번호·접속 주소는 plastic.pe.kr을 열 수 없습니다.</p>
      {message && <p className="text-sm text-[#8a5a32]">{message}</p>}

      {writing && (
        <div className="card p-5 space-y-3">
          <label className="block text-sm">이메일
            <input type="email" name="inquiry-email" autoComplete="email" value={form.email} onChange={(event) => { setForm({ ...form, email: event.target.value }); setVerified(false); setSent(false) }} className={field} required />
          </label>
          <label className="block text-sm">전화번호
            <input name="inquiry-phone" autoComplete="tel" value={form.phone} onChange={(event) => { setForm({ ...form, phone: event.target.value }); setVerified(false); setSent(false) }} className={field} required />
          </label>
          <button type="button" onClick={sendCode} className="btn-primary" style={{ color: '#fff' }}>이메일로 인증번호 받기</button>
          {sent && (
            <>
              <label className="block text-sm">메일로 받은 인증번호 6자리
                <input name="inquiry-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.replace(/\D/g, '') })} placeholder="123456" className={field} />
              </label>
              <label className="block text-sm">전화번호 끝 4자리
                <input name="phone-last4" inputMode="numeric" autoComplete="off" maxLength={4} value={form.last4} onChange={(event) => setForm({ ...form, last4: event.target.value.replace(/\D/g, '') })} placeholder="끝 4자리" className={field} />
              </label>
              <button type="button" onClick={confirmCode} className="btn-primary" style={{ color: '#fff' }}>인증번호 확인</button>
            </>
          )}
          {verified && (
            <>
              <label className="block text-sm">어떤 부분
                <select value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value })} className={field}>
                  {kinds.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label className="block text-sm">이름
                <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={field} required />
              </label>
              <label className="block text-sm">회사, 없으면 개인
                <input value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} className={field} />
              </label>
              <label className="block text-sm">문의 내용
                <textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} rows={6} className={field} required />
              </label>
              <label className="block text-sm">문의 비밀번호, 4자 이상
                <input type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className={field} minLength={4} />
              </label>
              <p className="text-xs text-[#6d5848]">이 비밀번호는 운영자, 매니저, 스태프가 볼 수 있습니다. 날짜와 시간은 자동으로 저장됩니다.</p>
              <button type="button" onClick={create} className="btn-primary" style={{ color: '#fff' }}>문의 저장</button>
            </>
          )}
        </div>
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
            {page > 1 && <button type="button" onClick={() => { setPage(page - 1); loadList(page - 1) }}>이전</button>}
            {Array.from({ length: pages }, (_, index) => index + 1).slice(Math.max(0, page - 5), Math.max(0, page - 5) + 10).map((number) => (
              <button type="button" key={number} onClick={() => { setPage(number); loadList(number) }} className="w-8 h-8 rounded-full text-sm" style={{ background: number === page ? '#8a5a32' : '#fff', color: number === page ? '#fff' : '#3b2a1d', border: '1px solid #eadfD2' }}>{number}</button>
            ))}
            {page < pages && <button type="button" onClick={() => { setPage(page + 1); loadList(page + 1) }}>다음</button>}
          </div>
        )}
      </section>

      {openId && (
        <section className="card p-5 space-y-3">
          <h2 className="font-semibold">문의 창</h2>
          {!detail && !team && (
            <div className="space-y-3">
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className={field} placeholder="문의 비밀번호" />
              <button type="button" onClick={() => open(openId, password)} className="btn-primary" style={{ color: '#fff' }}>열기</button>
            </div>
          )}
          {detail && (
            <>
              <p className="text-sm">{kindName(detail.kind)} · {new Date(detail.created_at).toLocaleString('ko-KR')}</p>
              <p className="text-sm">{detail.name} · {detail.company || '개인'} · {detail.phone} · {detail.email}</p>
              {team && detail.password_plain && <p className="text-sm">문의 비밀번호: {detail.password_plain}</p>}
              <p className="whitespace-pre-wrap leading-7">{detail.body}</p>
              {(detail.replies || []).map((item) => (
                <article key={item.id}>
                  <p className="text-xs text-[#6d5848]">{roleName(item.author_role)} · {item.author_name} · {new Date(item.created_at).toLocaleString('ko-KR')}</p>
                  <p className="whitespace-pre-wrap text-sm">{item.body}</p>
                </article>
              ))}
              <textarea value={reply} onChange={(event) => setReply(event.target.value)} rows={4} className={field} placeholder="답변 또는 추가 문의" />
              <button type="button" onClick={sendReply} className="btn-primary" style={{ color: '#fff' }}>답변 저장</button>
              {team && (
                <div className="border-t border-[#f0e6da] pt-3 space-y-2">
                  <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} className={field} placeholder="블랙리스트 이유를 적으세요." />
                  <button type="button" onClick={ban} className="text-sm text-red-700">블랙리스트에 올리기</button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {team && (
        <section className="card p-5 space-y-3">
          <h2 className="font-semibold">블랙리스트</h2>
          <p className="text-sm">운영자, 매니저, 스태프가 이유를 적고 관리합니다.</p>
          {bans.map((item) => (
            <article key={item.id} className="border-t border-[#f0e6da] pt-3 text-sm">
              <p>{item.name || '이름 없음'} · {item.email || '-'} · {item.phone || '-'}</p>
              <p className="whitespace-pre-wrap">이유: {item.reason}</p>
              <button type="button" onClick={() => lift(item.id)} className="text-xs text-[#8a5a32]">제한 해제</button>
            </article>
          ))}
          {bans.length === 0 && <p className="text-sm">올린 사람이 없습니다.</p>}
        </section>
      )}
    </div>
  )
}
