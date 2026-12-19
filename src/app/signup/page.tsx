'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const levels = [
  { id: 'expert', label: '전문가', hint: '현장에서 오래 일하셨거나, 자격과 경력을 갖고 계신 분입니다. 해 오신 일을 편하게 알려 주세요.' },
  { id: 'semi', label: '준전문가', hint: '교육이나 실무로 플라스틱을 익혀 가고 계신 분입니다. 배우신 내용이나 지금 하시는 일을 적어 주세요.' },
  { id: 'industry', label: '업종 종사자', hint: '관련 회사에서 일하시거나 사업을 하시는 분입니다. 회사와 하시는 일을 짧게 소개해 주세요.' },
  { id: 'student', label: '학생', hint: '학교에서 플라스틱을 공부하고 계신 분입니다. 공부하시는 분야를 짧게 적어 주셔도 됩니다.' },
]

export default function SignupPage() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [companyWebsite, setCompanyWebsite] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [department, setDepartment] = useState('')
  const [intro, setIntro] = useState('')
  const [level, setLevel] = useState('industry')
  const [files, setFiles] = useState<File[]>([])
  const [agree, setAgree] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agree) {
      setIsError(true)
      setMessage('이용과 개인정보 안내에 동의해야 가입할 수 있습니다.')
      return
    }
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
      intro: intro.trim(),
      member_level: level,
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { ...profile, agreed_terms: true } },
    })

    if (error || !data.user) {
      setIsError(true)
      setMessage(error?.message || '가입에 실패했습니다.')
      setLoading(false)
      return
    }

    if (data.session) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        nickname: profile.full_name,
        phone: profile.phone,
        company_name: profile.company_name,
        company_website: profile.company_website || null,
        job_title: profile.job_title || null,
        department: profile.department || null,
        intro: profile.intro || null,
        member_level: level,
        approved: false,
        agreed_terms: true,
        agreed_at: new Date().toISOString(),
      })

      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const path = `${data.user.id}/${Date.now()}_${safeName}`
        const { error: uploadError } = await supabase.storage.from('applications').upload(path, file)
        if (!uploadError) {
          await supabase.from('application_files').insert({ user_id: data.user.id, file_path: path, file_name: file.name })
        }
      }
    }

    setMessage(data.session
      ? '신청이 접수되었습니다. 관리자가 자료를 검토해 승인한 뒤에 게시판을 볼 수 있습니다.'
      : '가입 메일을 확인한 뒤 로그인해 주세요. 로그인 후에 자료 검토가 이어집니다.')
    setLoading(false)
  }

  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white text-[var(--foreground)]'

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-2 text-center">회원가입</h1>
      <p className="text-sm text-center mb-6 text-[var(--foreground)]/70">승인 전에는 게시판을 볼 수 없습니다.</p>
      <form onSubmit={handleSignup} className="card p-6 space-y-6">
        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-[var(--accent)]">기본 정보</legend>
          <div><label className="block text-sm mb-1">이름</label><input value={name} onChange={(e) => setName(e.target.value)} className={field} required /></div>
          <div><label className="block text-sm mb-1">전화번호</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className={field} required placeholder="010-0000-0000" /></div>
          <div><label className="block text-sm mb-1">이메일</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} required /></div>
          <div><label className="block text-sm mb-1">비밀번호</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} required minLength={6} /></div>
          <div><label className="block text-sm mb-1">회사 이름</label><input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={field} required /></div>
        </fieldset>
        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-[var(--foreground)]/60">선택 정보</legend>
          <div><label className="block text-sm mb-1">회사 웹사이트</label><input type="url" value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} className={field} placeholder="https://" /></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="block text-sm mb-1">직급</label><input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className={field} /></div>
            <div><label className="block text-sm mb-1">부서</label><input value={department} onChange={(e) => setDepartment(e.target.value)} className={field} /></div>
          </div>
          <div>
            <label className="block text-sm mb-1">간단한 소개 (500자 이내)</label>
            <textarea value={intro} maxLength={500} rows={5} onChange={(e) => setIntro(e.target.value)} className={field} placeholder="플라스틱과 관련해 해 오신 일, 관심 분야를 짧게 적어 주세요." />
            <p className="text-xs text-right mt-1">{intro.length}/500</p>
          </div>
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-[var(--accent)]">등급</legend>
          {levels.map((item) => (
            <label key={item.id} className="flex items-start gap-2 text-sm">
              <input type="radio" name="level" value={item.id} checked={level === item.id} onChange={() => setLevel(item.id)} className="mt-1" />
              <span><strong>{item.label}</strong> · {item.hint}</span>
            </label>
          ))}
          <div>
            <label className="block text-sm mb-1">관련 자료가 있으면 첨부해 주세요. 없어도 됩니다.</label>
            <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setFiles(Array.from(e.target.files || []))} className={field} />
          </div>
        </fieldset>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" required />
          <span><a href="/terms" target="_blank" className="text-[var(--accent)]">이용과 개인정보 안내</a>를 읽었고, 활동하지 않으면 이용이 제한될 수 있다는 점과 개인정보 보관에 동의합니다. 동의하지 않으면 가입할 수 없습니다.</span>
        </label>
        {message && <p className={`text-sm ${isError ? 'text-red-600' : 'text-green-700'}`}>{message}</p>}
        <button type="submit" disabled={loading || !agree} className="w-full rounded-xl py-3 font-semibold" style={{ color: '#ffffff', background: agree ? 'linear-gradient(135deg, #1f7ed6, #14b3c7)' : '#9ca3af' }}>
          {loading ? '신청 중...' : '가입 신청'}
        </button>
      </form>
    </div>
  )
}
