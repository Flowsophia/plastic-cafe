'use client'

import Link from 'next/link'
import { useI18n } from '@/lib/i18n'

export default function Home() {
  const { t } = useI18n()

  return (
    <div className="space-y-8">
      <section className="card overflow-hidden">
        <div className="grid md:grid-cols-[1.2fr_0.8fr]">
          <div className="p-8 md:p-10">
            <p className="text-sm tracking-wide text-[var(--accent)] mb-3">Plastic Cafe</p>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">플라스틱을 이야기하는 자리</h1>
            <p className="text-[var(--foreground)]/75 mb-6">
              {t.intro1}<br />
              {t.intro2}
            </p>
            <Link href="/posts" className="btn-primary inline-block">{t.board}</Link>
          </div>
          <div className="min-h-56 bg-[#efe2d2] relative">
            <svg viewBox="0 0 360 280" className="absolute inset-0 w-full h-full" aria-hidden="true">
              <rect width="360" height="280" fill="#efe2d2" />
              <circle cx="250" cy="70" r="46" fill="#d7e3d6" />
              <circle cx="78" cy="190" r="34" fill="#e7cbb4" />
              <rect x="70" y="78" width="210" height="130" rx="18" fill="#fffaf4" stroke="#c17f4a" strokeWidth="3" />
              <rect x="92" y="102" width="166" height="12" rx="6" fill="#e8c9a8" />
              <rect x="92" y="128" width="120" height="10" rx="5" fill="#d7e3d6" />
              <rect x="92" y="150" width="140" height="10" rx="5" fill="#f0e2d4" />
              <circle cx="268" cy="168" r="16" fill="#c17f4a" />
            </svg>
          </div>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-xl font-semibold mb-2">실제 글은 게시판에 있습니다</h2>
        <p className="text-sm text-[var(--foreground)]/70">
          첫 화면의 예전 예시 글은 빼 두었습니다. 회원들이 쓴 글은 게시판에서 볼 수 있습니다.
        </p>
      </section>
    </div>
  )
}
