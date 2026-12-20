'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function RecoverPage() {
  const [name, setName] = useState('')
  const [nick, setNick] = useState('')
  const [phone, setPhone] = useState('')
  const [company, setCompany] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [bad, setBad] = useState(false)
  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white'

  const find = async (e: React.FormEvent) => {
    e.preventDefault()
    setEmail('')
    setBad(false)
    setMessage('')
    const supabase = createClient()
    const { data, error } = await supabase.rpc('find_login', {
      p_name: name.trim(),
      p_nick: nick.trim(),
      p_phone: phone.trim(),
      p_company: company.trim(),
    })
    if (error || !data) {
      setBad(true)
      setMessage('가입 정보와 맞지 않습니다. 이름, 닉네임, 전화번호, 회사 이름을 모두 기억하지 못하면 찾을 수 없습니다. asiafield@msn.com 으로 가입하신 이름과 전화번호를 보내 확인을 요청해 주세요.')
      return
    }
    setEmail(String(data))
    setMessage('가입 정보와 같습니다. 아래 이메일이 로그인 아이디입니다.')
  }

  const sendReset = async () => {
    if (!email) return
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: 'https://www.plastic.pe.kr/login' })
    setBad(!!error)
    setMessage(error ? error.message : '비밀번호 재설정 메일을 그 주소로 보냈습니다. 본인 메일함에서 링크를 눌러야 바뀝니다.')
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-3 text-center">아이디 찾기</h1>
      <p className="text-sm text-center mb-6">가입할 때 적은 네 가지가 모두 같아야 이메일을 보여 줍니다.</p>
      <form onSubmit={find} className="card p-6 space-y-4">
        <label className="block text-sm">이름<input value={name} onChange={(e) => setName(e.target.value)} className={field} required /></label>
        <label className="block text-sm">닉네임<input value={nick} onChange={(e) => setNick(e.target.value)} className={field} required /></label>
        <label className="block text-sm">전화번호<input value={phone} onChange={(e) => setPhone(e.target.value)} className={field} required /></label>
        <label className="block text-sm">회사 이름<input value={company} onChange={(e) => setCompany(e.target.value)} className={field} required /></label>
        {message && <p className={'text-sm ' + (bad ? 'text-red-600' : 'text-green-700')}>{message}</p>}
        {email && <p className="text-sm font-semibold">로그인 아이디: {email}</p>}
        <button className="btn-primary w-full">가입 정보로 찾기</button>
        {email && <button type="button" onClick={sendReset} className="w-full text-sm text-[var(--accent)]">이 메일로 비밀번호 재설정</button>}
      </form>
      <p className="text-center mt-4 text-sm"><a href="/login" className="text-[var(--accent)]">로그인으로</a></p>
    </div>
  )
}
