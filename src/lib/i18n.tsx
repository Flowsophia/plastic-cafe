'use client'

import { createContext, useContext, useEffect, useState } from 'react'

export type Lang = 'ko' | 'en'

const dict = {
  ko: {
    board: '게시판',
    write: '글쓰기',
    notifications: '알림',
    profile: '프로필',
    login: '로그인',
    footer: '플라스틱을 사랑하는 사람들이 모이는 곳',
    intro1: '플라스틱 기술 노하우를 서로 나누고,',
    intro2: '좋은 이야기를 주고받는 따뜻한 공간입니다.',
    recent: '최근 이야기',
    views: '조회',
    comments: '댓글',
    qa: '질문&답변',
    tips: '노하우·팁',
  },
  en: {
    board: 'Board',
    write: 'Write',
    notifications: 'Alerts',
    profile: 'Profile',
    login: 'Log in',
    footer: 'A place for people who care about plastics',
    intro1: 'Share plastic know-how with each other,',
    intro2: 'and talk about what works in a friendly space.',
    recent: 'Recent stories',
    views: 'Views',
    comments: 'Comments',
    qa: 'Q&A',
    tips: 'Know-how',
  },
} as const

type LangDict = (typeof dict)['ko']
const I18nContext = createContext<{ lang: Lang; t: LangDict; toggle: () => void } | null>(null)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('ko')

  useEffect(() => {
    const saved = localStorage.getItem('plastic-cafe-lang')
    if (saved === 'en' || saved === 'ko') setLang(saved)
  }, [])

  const toggle = () => {
    setLang((prev) => {
      const next: Lang = prev === 'ko' ? 'en' : 'ko'
      localStorage.setItem('plastic-cafe-lang', next)
      return next
    })
  }

  return (
    <I18nContext.Provider value={{ lang, t: dict[lang], toggle }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside LanguageProvider')
  return value
}