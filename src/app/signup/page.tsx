'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/lib/i18n'

export default function SignupPage() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [companyWebsite, setCompanyWebsite] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [department, setDepartment] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const { t } = useI18n()

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setIsError(false)

    const supabase = createClient()
    const profile = {
      full_name: name.trim(),
      phone: phone.trim(),
      company_name: companyName.trim(),
      company_website: companyWebsite.trim(),
      job_title: jobTitle.trim(),
      department: department.trim(),
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: profile },
    })

    if (error) {
      setIsError(true)
      setMessage(error.message)
      setLoading(false)
      return
    }

    if (data.session && data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        nickname: profile.full_name,
        phone: profile.phone,
        company_name: profile.company_name,
        company_website: profile.company_website || null,
        job_title: profile.job_title || null,
        department: profile.department || null,
      })
    }

    setMessage(t.signupMail)
    setLoading(false)
  }

  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white'

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-center">{t.signup}</h1>
      <form onSubmit={handleSignup} className="card p-6 space-y-6">
        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-[var(--accent)]">기본 정보</legend>
          <div>
            <label className="block text-sm mb-1">이름</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={field} required />
          </div>
          <div>
            <label className="block text-sm mb-1">전화번호</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={field} required placeholder="010-0000-0000" />
          </div>
          <div>
            <label className="block text-sm mb-1">{t.email}</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} required />
          </div>
          <div>
            <label className="block text-sm mb-1">{t.password}</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} required minLength={6} />
          </div>
          <div>
            <label className="block text-sm mb-1">회사 이름</label>
            <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={field} required />
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-[var(--foreground)]/60">선택 정보</legend>
          <div>
            <label className="block text-sm mb-1">회사 웹사이트</label>
            <input type="url" value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} className={field} placeholder="https://" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-1">직급</label>
              <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className={field} />
            </div>
            <div>
              <label className="block text-sm mb-1">부서</label>
              <input value={department} onChange={(e) => setDepartment(e.target.value)} className={field} />
            </div>
          </div>
        </fieldset>

        {message && (
          <p className={`text-sm ${isError ? 'text-red-600' : 'text-green-700'}`}>{message}</p>
        )}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? t.signingUp : t.signup}
        </button>
      </form>
    </div>
  )
}
