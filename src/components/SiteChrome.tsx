'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { LanguageProvider, useI18n } from '@/lib/i18n'

const rankOf: Record<string, number> = { student: 1, industry: 2, semi: 3, expert: 4, staff: 5, manager: 6 }

function Chrome({ children }: { children: React.ReactNode }) {
  const { t, lang, toggle } = useI18n()
  const [loggedIn, setLoggedIn] = useState(false)
  const [canCalc, setCanCalc] = useState(false)
  const [canStudy, setCanStudy] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [role, setRole] = useState<'owner' | 'manager' | 'staff' | ''>('')

  useEffect(() => {
    const supabase = createClient()
    const load = async (userId?: string) => {
      if (!userId) {
        setLoggedIn(false)
        setCanCalc(false)
        setCanStudy(false)
        setRole('')
        return
      }
      setLoggedIn(true)
      const { data: profile } = await supabase.from('profiles').select('member_level, is_admin, approved').eq('id', userId).single()
      const owner = !!profile?.is_admin && profile?.member_level !== 'manager' && profile?.member_level !== 'staff'
      const manager = profile?.member_level === 'manager' && !!profile?.approved
      const staff = profile?.member_level === 'staff' && !!profile?.approved
      const allowed = owner || manager || staff
      const rank = rankOf[profile?.member_level || ''] || 0
      setCanCalc(allowed || (!!profile?.approved && rank >= 2))
      setCanStudy(allowed || !!profile?.approved)
      setRole(owner ? 'owner' : manager ? 'manager' : staff ? 'staff' : '')
    }
    supabase.auth.getUser().then(({ data }) => load(data.user?.id))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => load(session?.user?.id))
    return () => data.subscription.unsubscribe()
  }, [])

  const logout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/'
  }
  const menu = role === 'owner' ? (lang === 'ko' ? '관리자' : 'Admin') : role === 'manager' ? (lang === 'ko' ? '관리' : 'Manage') : (lang === 'ko' ? '스태프' : 'Staff')

  return (
    <div className={`pc-shell ${loggedIn ? 'pc-member' : ''}`}>
      <header className={loggedIn ? "pc-header" : "border-b border-[var(--border)] bg-[var(--card)]/80 backdrop-blur-sm sticky top-0 z-10"}>
        <div className={loggedIn ? "pc-header-inner" : "max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-4"}>
          <a href="/" className={loggedIn ? "pc-wordmark" : "text-xl font-bold text-[var(--accent)]"}>Plastic Cafe</a>
          {loggedIn && <button type="button" className="pc-menu-trigger" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-controls="pc-main-menu">{menuOpen ? (lang === 'ko' ? '닫기' : 'Close') : (lang === 'ko' ? '메뉴' : 'Menu')} <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span></button>}
          <nav id="pc-main-menu" className={loggedIn ? `pc-main-menu ${menuOpen ? 'pc-menu-open' : ''}` : "flex items-center gap-4 text-sm flex-wrap"}>
            <a href="/inquiry" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{lang === 'ko' ? '문의' : 'Inquiry'}</a>
            {loggedIn && <a href="/profile" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{lang === 'ko' ? '소통' : 'Talk'}</a>}
            {loggedIn && <a href="/posts" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{t.board}</a>}
            {loggedIn && <a href="/posts/new" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{t.write}</a>}
            {canStudy && <a href="/news" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{lang === 'ko' ? '뉴스' : 'News'}</a>}
            {canStudy && <a href="/papers" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{lang === 'ko' ? '논문' : 'Papers'}</a>}
            {loggedIn && <a href="/experts" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{lang === 'ko' ? '전문가' : 'Experts'}</a>}
            {canCalc && <a href="/calc" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{lang === 'ko' ? '계산기' : 'Calc'}</a>}
            {loggedIn && <a href="/notifications" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{t.notifications}</a>}
            {role && <a href="/admin" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{menu}</a>}
            {loggedIn ? (
              <button type="button" onClick={logout} className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{lang === 'ko' ? '로그아웃' : 'Log out'}</button>
            ) : (
              <a href="/login" className={loggedIn ? "pc-menu-link" : "hover:text-[var(--accent)]"}>{t.login}</a>
            )}
            <button type="button" onClick={toggle} className={loggedIn ? "pc-lang" : "border border-[var(--border)] rounded-full px-3 py-1 text-xs"}>{lang === 'ko' ? 'EN' : '한글'}</button>
          </nav>
        </div>
      </header>
      <main className="pc-content max-w-5xl mx-auto px-4 py-8">{children}</main>
      <footer className={`${loggedIn ? "pc-footer " : ""}border-t border-[var(--border)] mt-16 py-8 text-center text-sm text-[var(--foreground)]/60 space-y-2`}>
        <p>Plastic Cafe · {t.footer}</p>
        <p>운영자 유현 · <a href="mailto:asiafield@msn.com" className="underline">asiafield@msn.com</a> · <a href="https://www.flowsophia.com" className="underline">www.flowsophia.com</a></p>
        <p className="max-w-3xl mx-auto px-4">www.plastic.pe.kr의 글, 요약, 계산 화면, 회원 자료는 무단 수집·복제·배포·자동 스크랩을 금합니다.</p>
        <p className="max-w-3xl mx-auto px-4"><a href="/terms" className="underline">이용과 개인정보 안내</a> · 뉴스와 검색 결과는 외부 자료이며, 운영자의 고의 또는 중대한 과실이 아닌 그 내용에 대해 이 사이트는 책임을 지지 않습니다.</p>
      </footer>
    </div>
  )
}

export function SiteChrome({ children }: { children: React.ReactNode }) {
  return <LanguageProvider><Chrome>{children}</Chrome></LanguageProvider>
}
