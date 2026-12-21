'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

function korean(error: string) {
  if (/not confirmed/i.test(error)) return '가입 확인이 아직입니다. 메일함에서 확인 링크를 누르세요. 없으면 아래에서 확인 메일을 다시 받으세요.'
  if (/invalid login/i.test(error)) return '이메일 또는 비밀번호가 맞지 않습니다.'
  return error
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [bad, setBad] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setBad(false)
    const blocked = await supabase.rpc('is_blocked', { p_email: email, p_phone: '', p_ip: '' })
    if (blocked.data === true) {
      setBad(true)
      setMessage('이 이메일은 이용이 제한되어 있습니다.')
      setLoading(false)
      return
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setBad(true)
      setMessage(korean(error.message))
    } else {
      router.push('/')
      router.refresh()
    }
    setLoading(false)
  }

  const sendReset = async () => {
    if (!email) {
      setBad(true)
      setMessage('비밀번호를 찾을 이메일을 먼저 적으세요.')
      return
    }
    const blocked = await supabase.rpc('is_blocked', { p_email: email, p_phone: '', p_ip: '' })
    if (blocked.data === true) {
      setBad(true)
      setMessage('이 이메일은 이용이 제한되어 있습니다.')
      return
    }
    setBad(false)
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: 'https://www.plastic.pe.kr/login' })
    setMessage(error ? korean(error.message) : '비밀번호 재설정 메일을 보냈습니다. 메일함을 확인하세요.')
    if (error) setBad(true)
  }

  const sendConfirm = async () => {
    if (!email) {
      setBad(true)
      setMessage('확인 메일을 받을 이메일을 먼저 적으세요.')
      return
    }
    const blocked = await supabase.rpc('is_blocked', { p_email: email, p_phone: '', p_ip: '' })
    if (blocked.data === true) {
      setBad(true)
      setMessage('이 이메일은 이용이 제한되어 있습니다.')
      return
    }
    setBad(false)
    const { error } = await supabase.auth.resend({ type: 'signup', email })
    setMessage(error ? korean(error.message) : '가입 확인 메일을 다시 보냈습니다.')
    if (error) setBad(true)
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-center">로그인</h1>
      <form onSubmit={handleLogin} className="card p-6 space-y-4">
        <div>
          <label className="block text-sm mb-1">이메일</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white" required />
        </div>
        <div>
          <label className="block text-sm mb-1">비밀번호</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white" required />
        </div>
        {message && <p className={'text-sm ' + (bad ? 'text-red-600' : 'text-green-700')}>{message}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? '로그인 중...' : '로그인'}</button>
        <div className="flex justify-between text-sm">
          <button type="button" onClick={sendReset} className="text-[var(--accent)]">비밀번호 찾기</button>
          <a href="/recover" className="text-[var(--accent)]">아이디 찾기</a>
          <button type="button" onClick={sendConfirm} className="text-[var(--accent)]">확인 메일 다시 받기</button>
        </div>
        <p className="text-xs text-[var(--foreground)]/60">로그인 아이디는 가입할 때 적은 이메일입니다. 이메일을 모르면 아이디 찾기에서 가입 정보를 확인합니다.</p>
      </form>
      <p className="text-center mt-4 text-sm">계정이 없으신가요? <a href="/signup" className="text-[var(--accent)]">회원가입</a></p>
    </div>
  )
}
