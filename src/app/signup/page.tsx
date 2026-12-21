'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const levels = [
  { id: 'manager', label: '매니저 신청', hint: '운영자를 도와 회원 승인, 뉴스, 본인 일정을 맡고 싶은 분입니다. 신청만으로 권한이 생기지 않고, 운영자가 승인한 뒤에 열립니다.' },
  { id: 'staff', label: '스태프 신청', hint: '운영자와 매니저가 맡기는 회원 관리와 뉴스를 돕고 싶은 분입니다. 신청만으로 권한이 생기지 않고, 승인한 뒤에 열립니다.' },
  { id: 'expert', label: '전문가', hint: '현장에서 오래 일하셨거나, 자격과 경력을 갖고 계신 분입니다. 해 오신 일을 편하게 알려 주세요.' },
  { id: 'semi', label: '준전문가', hint: '교육이나 실무로 플라스틱을 익혀 가고 계신 분입니다. 배우신 내용이나 지금 하시는 일을 적어 주세요.' },
  { id: 'industry', label: '업종 종사자', hint: '관련 회사에서 일하시거나 사업을 하시는 분입니다. 회사와 하시는 일을 짧게 소개해 주세요.' },
  { id: 'student', label: '학생', hint: '학교에서 플라스틱을 공부하고 계신 분입니다. 공부하시는 분야를 짧게 적어 주셔도 됩니다.' },
]
const motives = [
  { id: 'share', label: '현장에서 배운 기술을 나누고 싶어서' },
  { id: 'ask', label: '불량과 가공 문제를 묻고 싶어서' },
  { id: 'meet', label: '같은 업종 사람들과 이야기하고 싶어서' },
  { id: 'study', label: '플라스틱 공부와 자료를 보고 싶어서' },
  { id: 'custom', label: '직접 입력' },
]

function withSite(value: string) {
  const text = value.trim()
  if (!text) return ''
  if (/^https?:\/\//i.test(text)) return text
  return 'https://' + text.replace(/^\/+/, '')
}

export default function SignupPage() {
  const [name, setName] = useState('')
  const [nick, setNick] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [verified, setVerified] = useState(false)
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [show1, setShow1] = useState(false)
  const [show2, setShow2] = useState(false)
  const [companyName, setCompanyName] = useState('')
  const [companyWebsite, setCompanyWebsite] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [department, setDepartment] = useState('')
  const [intro, setIntro] = useState('')
  const [motive, setMotive] = useState('share')
  const [motiveText, setMotiveText] = useState('')
  const [level, setLevel] = useState('industry')
  const [agree, setAgree] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white text-[var(--foreground)]'

  const sendCode = async () => {
    setIsError(false)
    setMessage('')
    setSent(false)
    setVerified(false)
    const response = await fetch('/api/signup-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const json = await response.json().catch(() => ({}))
    if (!response.ok) {
      setIsError(true)
      setMessage(json.error || '인증번호를 보내지 못했습니다.')
      return
    }
    setSent(true)
    setMessage('plastic.pe.kr이 인증번호 6자리를 보냈습니다. 메일함을 확인하고 아래에 적으세요.')
  }

  const confirmCode = async () => {
    const supabase = createClient()
    const { error } = await supabase.rpc('confirm_signup_code', { p_email: email.trim(), p_code: code })
    if (error) {
      setIsError(true)
      setMessage(error.message)
      return
    }
    setIsError(false)
    setVerified(true)
    setMessage('plastic.pe.kr 인증번호가 확인되었습니다. 이제 가입 정보를 적으세요.')
  }

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!verified) {
      setIsError(true)
      setMessage('먼저 plastic.pe.kr 인증번호를 확인하세요.')
      return
    }
    if (!agree) {
      setIsError(true)
      setMessage('이용과 개인정보 안내에 동의해야 가입할 수 있습니다.')
      return
    }
    if (password !== password2) {
      setIsError(true)
      setMessage('비밀번호와 비밀번호 확인이 같지 않습니다.')
      return
    }
    if (motive === 'custom' && !motiveText.trim()) {
      setIsError(true)
      setMessage('가입 동기를 직접 적어 주세요.')
      return
    }
    setLoading(true)
    setMessage('')
    setIsError(false)

    const supabase = createClient()
    const taken = await supabase.rpc('signup_taken', { p_nick: nick.trim(), p_email: email.trim() })
    if (taken.error) {
      setIsError(true)
      setMessage(taken.error.message)
      setLoading(false)
      return
    }
    if (taken.data === 'nick') {
      setIsError(true)
      setMessage('이미 있는 닉네임입니다. 다른 닉네임을 적어 주세요.')
      setLoading(false)
      return
    }
    if (taken.data === 'email') {
      setIsError(true)
      setMessage('이미 가입된 이메일입니다. 한 사람당 아이디는 하나입니다.')
      setLoading(false)
      return
    }

    const why = motive === 'custom' ? motiveText.trim() : motives.find((item) => item.id === motive)?.label || ''
    const profile = {
      full_name: name.trim(),
      nickname: nick.trim(),
      phone: phone.trim(),
      company_name: companyName.trim(),
      company_website: withSite(companyWebsite),
      job_title: jobTitle.trim(),
      department: department.trim(),
      intro: intro.trim(),
      motivation: why,
      member_level: level,
      approved: false,
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { ...profile, agreed_terms: true } },
    })

    if (error || !data.user) {
      setIsError(true)
      setMessage(/already/i.test(error?.message || '') ? '이미 가입된 이메일입니다. 한 사람당 아이디는 하나입니다.' : (error?.message || '가입에 실패했습니다.'))
      setLoading(false)
      return
    }

    if (data.session) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        nickname: profile.nickname,
        full_name: profile.full_name,
        phone: profile.phone,
        company_name: profile.company_name,
        company_website: profile.company_website || null,
        job_title: profile.job_title || null,
        department: profile.department || null,
        intro: profile.intro || null,
        motivation: why,
        member_level: level,
        login_email: email.trim(),
        approved: false,
        agreed_terms: true,
        agreed_at: new Date().toISOString(),
      })
    }

    const checked = await fetch('/api/signup-confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), code, userId: data.user.id }),
    })
    const checkedJson = await checked.json().catch(() => ({}))
    if (!checked.ok) {
      setIsError(true)
      setMessage(checkedJson.error || '인증번호 확인은 되었지만 가입 확정에 실패했습니다.')
      setLoading(false)
      return
    }

    const asked = level === 'manager' || level === 'staff'
    setMessage(asked
      ? 'plastic.pe.kr 인증번호로 이메일을 확인했습니다. 운영자가 승인한 뒤에 매니저 또는 스태프 권한이 열립니다.'
      : 'plastic.pe.kr 인증번호로 이메일을 확인했습니다. 운영자가 승인한 뒤에 사이트를 이용할 수 있습니다.')
    setLoading(false)
  }

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-2 text-center">회원가입</h1>
      <p className="text-sm text-center mb-3 text-[var(--foreground)]/70">먼저 plastic.pe.kr이 보낸 인증번호를 확인해야 가입 정보를 적을 수 있습니다. 이메일 하나는 한 사람만 쓸 수 있습니다.</p>
      <p className="text-sm text-center mb-6">이름, 닉네임, 전화번호, 회사 이름은 나중에 아이디를 찾을 때 필요합니다. 닉네임은 등급 이름이 아니며, 이미 있는 닉네임은 쓸 수 없습니다.</p>
      <form onSubmit={handleSignup} className="card p-6 space-y-6">
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-[var(--accent)]">plastic.pe.kr 이메일 인증</legend>
          <div>
            <label className="block text-sm mb-1">이메일</label>
            <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setSent(false); setVerified(false) }} className={field} required />
            <p className="text-xs mt-1 text-[var(--foreground)]/60">인증번호는 notice@plastic.pe.kr 에서 보냅니다. 네이버나 구글이 보내는 메일이 아닙니다.</p>
          </div>
          <button type="button" onClick={sendCode} className="text-sm rounded-full px-4 py-2 text-white" style={{ background: '#8a5a32' }}>인증번호 받기</button>
          {sent && !verified && (
            <div className="space-y-3">
              <label className="block text-sm">메일로 받은 인증번호 6자리
                <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" className={field + ' mt-1'} placeholder="123456" />
              </label>
              <button type="button" onClick={confirmCode} className="text-sm rounded-full px-4 py-2 text-white" style={{ background: '#8a5a32' }}>인증번호 확인</button>
            </div>
          )}
          {verified && <p className="text-sm text-green-700">이 이메일은 plastic.pe.kr 인증번호로 확인되었습니다.</p>}
        </fieldset>

        {verified && (
          <>
            <fieldset className="space-y-4">
              <legend className="text-sm font-semibold text-[var(--accent)]">기본 정보</legend>
              <div><label className="block text-sm mb-1">이름</label><input value={name} onChange={(e) => setName(e.target.value)} className={field} required /></div>
              <div>
                <label className="block text-sm mb-1">닉네임</label>
                <input value={nick} onChange={(e) => setNick(e.target.value)} className={field} required />
              </div>
              <div><label className="block text-sm mb-1">전화번호</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className={field} required placeholder="010-0000-0000" /></div>
              <div>
                <label className="block text-sm mb-1">비밀번호</label>
                <div className="relative">
                  <input type={show1 ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className={field + ' pr-16'} required minLength={6} />
                  <button type="button" onClick={() => setShow1((prev) => !prev)} className="absolute right-3 top-2 text-xs text-[#8a5a32]">{show1 ? '숨기기' : '보기'}</button>
                </div>
              </div>
              <div>
                <label className="block text-sm mb-1">비밀번호 확인</label>
                <div className="relative">
                  <input type={show2 ? 'text' : 'password'} value={password2} onChange={(e) => setPassword2(e.target.value)} className={field + ' pr-16'} required minLength={6} />
                  <button type="button" onClick={() => setShow2((prev) => !prev)} className="absolute right-3 top-2 text-xs text-[#8a5a32]">{show2 ? '숨기기' : '보기'}</button>
                </div>
              </div>
              <div><label className="block text-sm mb-1">회사 이름</label><input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={field} required /></div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-[var(--accent)]">가입 동기</legend>
              {motives.map((item) => (
                <label key={item.id} className="flex items-start gap-2 text-sm">
                  <input type="radio" name="motive" value={item.id} checked={motive === item.id} onChange={() => setMotive(item.id)} className="mt-1" />
                  <span>{item.label}</span>
                </label>
              ))}
              {motive === 'custom' && (
                <textarea value={motiveText} onChange={(e) => setMotiveText(e.target.value)} rows={3} maxLength={300} className={field} placeholder="가입하려는 이유를 직접 적어 주세요." required />
              )}
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="text-sm font-semibold text-[var(--foreground)]/60">선택 정보</legend>
              <div>
                <label className="block text-sm mb-1">회사 웹사이트</label>
                <input value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} className={field} placeholder="www.company.com" />
              </div>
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
            </fieldset>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" required />
              <span><a href="/terms" target="_blank" className="text-[var(--accent)]">이용과 개인정보 안내</a>를 읽었습니다. plastic.pe.kr 인증번호를 입력해야 가입이 진행되며, 이름·닉네임·전화번호·회사 이름은 아이디를 찾을 때 필요합니다. 매니저나 스태프를 신청해도 운영자가 승인하기 전에는 권한이 없습니다.</span>
            </label>
            <button type="submit" disabled={loading || !agree} className="w-full rounded-xl py-3 font-semibold" style={{ color: '#ffffff', background: agree ? 'linear-gradient(135deg, #1f7ed6, #14b3c7)' : '#9ca3af' }}>
              {loading ? '신청 중...' : '가입 신청'}
            </button>
          </>
        )}
        {message && <p className={`text-sm ${isError ? 'text-red-600' : 'text-green-700'}`}>{message}</p>}
      </form>
    </div>
  )
}
