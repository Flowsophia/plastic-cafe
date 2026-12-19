'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const rankOf: Record<string, number> = { student: 1, industry: 2, semi: 3, expert: 4 }

export default function CalcPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [mode, setMode] = useState('output')
  const [sg, setSg] = useState('0.92')
  const [width, setWidth] = useState('1000')
  const [thick, setThick] = useState('50')
  const [speed, setSpeed] = useState('100')
  const [length, setLength] = useState('1000')
  const [diameter, setDiameter] = useState('400')
  const [core, setCore] = useState('76')

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        setAllowed(false)
        return
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('member_level, is_admin, approved')
        .eq('id', data.user.id)
        .single()
      const rank = rankOf[profile?.member_level || ''] || 0
      setAllowed(!!profile?.is_admin || (!!profile?.approved && rank >= 2))
    })
  }, [])

  const n = (value: string) => Number(value) || 0
  const widthM = n(width) / 1000
  const thickM = n(thick) / 1e6
  const thickMm = n(thick) / 1000
  const output = n(speed) * widthM * thickM * (n(sg) * 1000) * 60
  const rewindD = Math.sqrt(n(core) ** 2 + (4 * n(length) * 1000 * thickMm) / Math.PI)
  const rewindL = (Math.PI * (n(diameter) ** 2 - n(core) ** 2)) / (4 * thickMm) / 1000
  const weight = (Math.PI / 4) * (n(diameter) ** 2 - n(core) ** 2) * n(width) * n(sg) / 1e6

  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white'

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) {
    return (
      <div className="card p-8 max-w-xl mx-auto">
        <h1 className="text-2xl font-bold mb-3">계산기</h1>
        <p>토출량과 슬리터 계산은 업종 종사자, 준전문가, 전문가만 사용할 수 있습니다.</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">플라스틱 계산기</h1>
      <div className="flex flex-wrap gap-2">
        {[
          ['output', '토출량'],
          ['diameter', '권취 지름'],
          ['length', '권취 길이'],
          ['weight', '제품 중량'],
        ].map(([id, label]) => (
          <button key={id} type="button" onClick={() => setMode(id)} className="px-3 py-1 rounded-full border text-sm" style={mode === id ? { background: '#1f7ed6', color: '#fff' } : undefined}>
            {label}
          </button>
        ))}
      </div>

      <form className="card p-6 space-y-4" onSubmit={(e) => e.preventDefault()}>
        <label className="block text-sm">비중 (g/cm³)
          <input className={field} value={sg} onChange={(e) => setSg(e.target.value)} />
        </label>
        <label className="block text-sm">원단 폭 (mm)
          <input className={field} value={width} onChange={(e) => setWidth(e.target.value)} />
        </label>
        {(mode === 'output' || mode === 'diameter' || mode === 'length') && (
          <label className="block text-sm">두께 (μm)
            <input className={field} value={thick} onChange={(e) => setThick(e.target.value)} />
          </label>
        )}
        {mode === 'output' && (
          <label className="block text-sm">라인 속도 (m/min)
            <input className={field} value={speed} onChange={(e) => setSpeed(e.target.value)} />
          </label>
        )}
        {mode === 'diameter' && (
          <label className="block text-sm">권취 길이 (m)
            <input className={field} value={length} onChange={(e) => setLength(e.target.value)} />
          </label>
        )}
        {(mode === 'length' || mode === 'weight') && (
          <label className="block text-sm">권취 지름 (mm)
            <input className={field} value={diameter} onChange={(e) => setDiameter(e.target.value)} />
          </label>
        )}
        {mode !== 'output' && (
          <label className="block text-sm">코어 외경 (mm)
            <input className={field} value={core} onChange={(e) => setCore(e.target.value)} />
          </label>
        )}

        <div className="rounded-xl p-4 bg-white/80">
          {mode === 'output' && <p className="text-xl font-bold">토출량 {output.toFixed(1)} kg/h</p>}
          {mode === 'diameter' && <p className="text-xl font-bold">권취 지름 {rewindD.toFixed(1)} mm</p>}
          {mode === 'length' && <p className="text-xl font-bold">권취 길이 {rewindL.toFixed(1)} m</p>}
          {mode === 'weight' && <p className="text-xl font-bold">제품 중량 {weight.toFixed(2)} kg</p>}
          <p className="text-xs mt-2 text-[var(--foreground)]/60">
            토출량 = 속도 × 폭 × 두께 × 비중. 슬리터는 권취 단면이 원이라고 보고 계산합니다.
          </p>
        </div>
      </form>
    </div>
  )
}
