'use client'

import Link from 'next/link'
import { useI18n } from '@/lib/i18n'

export default function Home() {
  const { t } = useI18n()

  return (
    <div className="space-y-8">
      <section className="card p-8 md:p-10 max-w-2xl">
        <p className="text-sm tracking-wide text-[var(--accent)] mb-3">Plastic Cafe</p>
        <h1 className="text-3xl md:text-4xl font-bold mb-4">플라스틱을 이야기하는 자리</h1>
        <p className="text-[var(--foreground)]/75 mb-6">
          {t.intro1}<br />
          {t.intro2}
        </p>
        <Link href="/posts" className="btn-primary inline-block">{t.board}</Link>
      </section>

      <section className="card p-6 max-w-2xl">
        <h2 className="text-xl font-semibold mb-2">실제 글은 게시판에 있습니다</h2>
        <p className="text-sm text-[var(--foreground)]/70">
          회원들이 쓴 글은 게시판에서 볼 수 있습니다.
        </p>
      </section>
    </div>
  )
}
