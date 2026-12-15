'use client'

import { useI18n } from '@/lib/i18n'

export default function Home() {
  const { t } = useI18n()

  return (
    <div className="space-y-10">
      <section className="text-center py-12">
        <h1 className="text-4xl font-bold text-[var(--foreground)] mb-4">Plastic Cafe</h1>
        <p className="text-lg text-[var(--foreground)]/70 max-w-xl mx-auto">
          {t.intro1}<br />
          {t.intro2}
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-4">{t.recent}</h2>
        <div className="grid gap-4">
          <div className="card p-5">
            <div className="text-sm text-[var(--accent)] mb-1">{t.qa}</div>
            <h3 className="font-medium text-lg">사출 시 웰드라인 줄이는 방법 있을까요?</h3>
            <p className="text-sm text-[var(--foreground)]/60 mt-2">{t.views} 128 · {t.comments} 7</p>
          </div>
          <div className="card p-5">
            <div className="text-sm text-[var(--accent)] mb-1">{t.tips}</div>
            <h3 className="font-medium text-lg">재생 PP 사용할 때 주의할 점</h3>
            <p className="text-sm text-[var(--foreground)]/60 mt-2">{t.views} 89 · {t.comments} 4</p>
          </div>
        </div>
      </section>
    </div>
  );
}