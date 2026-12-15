'use client'

import { LanguageProvider, useI18n } from '@/lib/i18n'

function Chrome({ children }: { children: React.ReactNode }) {
  const { t, lang, toggle } = useI18n()

  return (
    <>
      <header className="border-b border-[var(--border)] bg-[var(--card)]/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <a href="/" className="text-xl font-bold text-[var(--accent)]">Plastic Cafe</a>
          <nav className="flex items-center gap-4 text-sm">
            <a href="/posts" className="hover:text-[var(--accent)]">{t.board}</a>
            <a href="/posts/new" className="hover:text-[var(--accent)]">{t.write}</a>
            <a href="/notifications" className="hover:text-[var(--accent)]">{t.notifications}</a>
            <a href="/profile" className="hover:text-[var(--accent)]">{t.profile}</a>
            <a href="/login" className="hover:text-[var(--accent)]">{t.login}</a>
            <button type="button" onClick={toggle} className="border border-[var(--border)] rounded-full px-3 py-1 text-xs">
              {lang === 'ko' ? 'EN' : '한글'}
            </button>
          </nav>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8">{children}</main>
      <footer className="border-t border-[var(--border)] mt-16 py-8 text-center text-sm text-[var(--foreground)]/60">
        Plastic Cafe · {t.footer}
      </footer>
    </>
  )
}

export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <Chrome>{children}</Chrome>
    </LanguageProvider>
  )
}