'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const handleSignup = async (e: React.FormEvent) => {
  e.preventDefault()
  setLoading(true)
  setMessage('')

  const supabase = createClient()   // ← 이 줄을 추가하세요
  const { error } = await supabase.auth.signUp({ email, password })

  if (error) {
    setMessage(error.message)
  } else {
    setMessage('가입 확인 메일을 보냈습니다. 이메일을 확인해 주세요.')
  }
  setLoading(false)
}

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-center">회원가입</h1>
      <form onSubmit={handleSignup} className="card p-6 space-y-4">
        <div>
          <label className="block text-sm mb-1">이메일</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white"
            required
          />
        </div>
        <div>
          <label className="block text-sm mb-1">비밀번호</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white"
            required
            minLength={6}
          />
        </div>
        {message && <p className="text-sm text-green-700">{message}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? '가입 중...' : '회원가입'}
        </button>
      </form>
    </div>
  )
}
