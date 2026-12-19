'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const rankOf: Record<string, number> = { student: 1, industry: 2, semi: 3, expert: 4 }

const materials = [
  { name: 'PE', sg: '0.92' },
  { name: 'PP', sg: '0.90' },
  { name: 'PET', sg: '1.40' },
  { name: 'NY', sg: '1.14' },
  { name: 'AL', sg: '2.70' },
  { name: '셀로판', sg: '1.44' },
  { name: 'PLA', sg: '1.24' },
  { name: 'PBT', sg: '1.31' },
  { name: 'PBA', sg: '1.23' },
  { name: 'EVA', sg: '0.94' },
  { name: '접착제', sg: '1.15' },
  { name: '직접입력', sg: '1.00' },
]

type Layer = { id: string; material: string; thick: string; sg: string }

const presets: Record<string, Layer[]> = {
  'PET/PE': [
    { id: 'a', material: 'PET', thick: '12', sg: '1.40' },
    { id: 'b', material: 'PE', thick: '40', sg: '0.92' },
  ],
  'PET/접착/PE': [
    { id: 'a', material: 'PET', thick: '12', sg: '1.40' },
    { id: 'b', material: '접착제', thick: '2.5', sg: '1.15' },
    { id: 'c', material: 'PE', thick: '40', sg: '0.92' },
  ],
  'PET/PP': [
    { id: 'a', material: 'PET', thick: '12', sg: '1.40' },
    { id: 'b', material: 'PP', thick: '30', sg: '0.90' },
  ],
  'PET/접착/PP': [
    { id: 'a', material: 'PET', thick: '12', sg: '1.40' },
    { id: 'b', material: '접착제', thick: '2.5', sg: '1.15' },
    { id: 'c', material: 'PP', thick: '30', sg: '0.90' },
  ],
}

function num(value: string) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

export default function CalcPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [coreKind, setCoreKind] = useState<'3' | '6' | 'manual'>('3')
  const [wall, setWall] = useState('7')
  const [manualOd, setManualOd] = useState('90')
  const [layers, setLayers] = useState<Layer[]>([{ id: '1', material: 'PE', thick: '50', sg: '0.92' }])
  const [width, setWidth] = useState('1000')
  const [length, setLength] = useState('1000')
  const [diameter, setDiameter] = useState('400')
  const [speed, setSpeed] = useState('100')
  const [ask, setAsk] = useState<'diameter' | 'length' | 'weight'>('diameter')
  const [process, setProcess] = useState<'extrusion' | 'solventless' | 'solvent'>('solventless')
  const [parts, setParts] = useState<1 | 2 | 3>(2)
  const [withSolvent, setWithSolvent] = useState(false)
  const [ratioA, setRatioA] = useState('100')
  const [ratioB, setRatioB] = useState('50')
  const [ratioC, setRatioC] = useState('10')
  const [solidA, setSolidA] = useState('100')
  const [solidB, setSolidB] = useState('100')
  const [solidC, setSolidC] = useState('0')
  const [solventRatio, setSolventRatio] = useState('0')
  const [dryGsm, setDryGsm] = useState('2.5')
  const [coatSg, setCoatSg] = useState('1.15')
  const [useCoat, setUseCoat] = useState(false)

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

  const coreOd = coreKind === '3'
    ? 76.2 + num(wall) * 2
    : coreKind === '6'
      ? 152.4 + num(wall) * 2
      : num(manualOd)

  const filmLayers = useMemo(() => layers.filter((layer) => num(layer.thick) > 0), [layers])

  const mixSolids = useMemo(() => {
    if (process === 'extrusion') return 1
    const a = num(ratioA)
    const b = parts >= 2 ? num(ratioB) : 0
    const c = parts >= 3 ? num(ratioC) : 0
    const solvent = withSolvent || process === 'solvent' ? num(solventRatio) : 0
    const solidMass = a * num(solidA) + b * num(solidB) + c * num(solidC)
    const total = a + b + c + solvent
    if (total <= 0) return 0
    return solidMass / total / 100
  }, [process, parts, withSolvent, ratioA, ratioB, ratioC, solidA, solidB, solidC, solventRatio])

  const dry = num(dryGsm)
  const wet = mixSolids > 0 ? dry / mixSolids : 0
  const solventGsm = Math.max(wet - dry, 0)
  const dryThick = num(coatSg) > 0 ? dry / num(coatSg) : 0
  const stack = useCoat && dryThick > 0
    ? [...filmLayers, { id: 'coat', material: '코팅', thick: String(dryThick), sg: coatSg }]
    : filmLayers
  const totalThick = stack.reduce((sum, layer) => sum + num(layer.thick), 0)
  const totalGsm = stack.reduce((sum, layer) => sum + num(layer.thick) * num(layer.sg), 0)
  const rewindD = totalThick > 0 ? Math.sqrt(coreOd ** 2 + (4 * num(length) * totalThick) / Math.PI) : 0
  const rewindL = totalThick > 0 ? (Math.PI * (num(diameter) ** 2 - coreOd ** 2)) / (4 * totalThick) : 0
  const usedLength = ask === 'length' ? rewindL : num(length)
  const weight = totalGsm * (num(width) / 1000) * usedLength / 1000
  const hourly = (gsm: number) => gsm * (num(width) / 1000) * num(speed) * 60 / 1000

  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white'
  const updateLayer = (id: string, patch: Partial<Layer>) => {
    setLayers((prev) => prev.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer)))
  }

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) {
    return (
      <div className="card p-8 max-w-xl mx-auto">
        <h1 className="text-2xl font-bold mb-3">계산기</h1>
        <p>이 계산기는 업종 종사자, 준전문가, 전문가만 사용할 수 있습니다.</p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">플라스틱 계산기</h1>
      <p className="text-sm text-[var(--foreground)]/70">비중은 대표값입니다. 공기층과 권취 경도는 넣지 않은 기준 계산입니다.</p>

      <section className="card p-6 space-y-3">
        <h2 className="font-semibold">코어</h2>
        <div className="flex flex-wrap gap-2">
          {([['3', '3인치'], ['6', '6인치'], ['manual', '직접 입력']] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => { setCoreKind(id); setWall(id === '6' ? '8' : '7') }} className="px-3 py-1 rounded-full border text-sm" style={coreKind === id ? { background: '#1f7ed6', color: '#fff' } : undefined}>{label}</button>
          ))}
        </div>
        {coreKind === 'manual' ? (
          <label className="block text-sm">코어 외경 (mm)
            <input className={field} value={manualOd} onChange={(e) => setManualOd(e.target.value)} />
          </label>
        ) : (
          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            <p>내경 {coreKind === '3' ? '76.2' : '152.4'} mm</p>
            <label>두께 (mm)
              <input className={field} value={wall} onChange={(e) => setWall(e.target.value)} />
            </label>
            <p className="font-semibold">외경 {coreOd.toFixed(1)} mm</p>
          </div>
        )}
        <p className="text-xs text-[var(--foreground)]/60">외경 = 내경 + 두께 × 2. 권취 계산에는 외경을 씁니다.</p>
      </section>

      <section className="card p-6 space-y-3">
        <h2 className="font-semibold">필름과 라미네이션</h2>
        <div className="flex flex-wrap gap-2">
          {Object.keys(presets).map((name) => (
            <button key={name} type="button" className="px-3 py-1 rounded-full border text-sm" onClick={() => setLayers(presets[name].map((layer) => ({ ...layer })))}>{name}</button>
          ))}
        </div>
        {layers.map((layer, index) => (
          <div key={layer.id} className="grid sm:grid-cols-4 gap-2 items-end">
            <label className="text-sm">층 {index + 1}
              <select className={field} value={layer.material} onChange={(e) => {
                const found = materials.find((item) => item.name === e.target.value)
                updateLayer(layer.id, { material: e.target.value, sg: found?.sg || layer.sg })
              }}>
                {materials.map((item) => <option key={item.name}>{item.name}</option>)}
              </select>
            </label>
            <label className="text-sm">두께 (μm)
              <input className={field} value={layer.thick} onChange={(e) => updateLayer(layer.id, { thick: e.target.value })} />
            </label>
            <label className="text-sm">비중
              <input className={field} value={layer.sg} onChange={(e) => updateLayer(layer.id, { sg: e.target.value })} />
            </label>
            <button type="button" className="text-sm text-red-600" onClick={() => setLayers((prev) => prev.filter((item) => item.id !== layer.id))}>삭제</button>
          </div>
        ))}
        <button type="button" className="text-sm text-[var(--accent)]" onClick={() => setLayers((prev) => [...prev, { id: String(Date.now()), material: '접착제', thick: '2.5', sg: '1.15' }])}>접착제 또는 필름 층 추가</button>
      </section>

      <section className="card p-6 space-y-3">
        <h2 className="font-semibold">코팅 · 접착</h2>
        <div className="flex flex-wrap gap-2">
          {([['extrusion', '압출코팅'], ['solventless', '무용제'], ['solvent', '용제형']] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => { setProcess(id); setWithSolvent(id === 'solvent'); if (id !== 'solvent') setSolventRatio('0'); if (id === 'extrusion') { setParts(1); setSolidA('100') } }} className="px-3 py-1 rounded-full border text-sm" style={process === id ? { background: '#1f7ed6', color: '#fff' } : undefined}>{label}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {([1, 2, 3] as const).map((count) => (
            <button key={count} type="button" onClick={() => setParts(count)} className="px-3 py-1 rounded-full border text-sm" style={parts === count ? { background: '#14b3c7', color: '#fff' } : undefined}>{count}액형</button>
          ))}
          <button type="button" onClick={() => setWithSolvent((v) => !v)} className="px-3 py-1 rounded-full border text-sm" style={withSolvent ? { background: '#1d3d66', color: '#fff' } : undefined}>{withSolvent ? '용제 있음' : '용제 없음'}</button>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-sm">주제 배합<input className={field} value={ratioA} onChange={(e) => setRatioA(e.target.value)} /></label>
          <label className="text-sm">주제 고형분 (%)<input className={field} value={solidA} onChange={(e) => setSolidA(e.target.value)} /></label>
          {parts >= 2 && <>
            <label className="text-sm">경화제 배합<input className={field} value={ratioB} onChange={(e) => setRatioB(e.target.value)} /></label>
            <label className="text-sm">경화제 고형분 (%)<input className={field} value={solidB} onChange={(e) => setSolidB(e.target.value)} /></label>
          </>}
          {parts >= 3 && <>
            <label className="text-sm">3액 배합<input className={field} value={ratioC} onChange={(e) => setRatioC(e.target.value)} /></label>
            <label className="text-sm">3액 고형분 (%)<input className={field} value={solidC} onChange={(e) => setSolidC(e.target.value)} /></label>
          </>}
          {(withSolvent || process === 'solvent') && (
            <label className="text-sm">용제 배합 (고형분 0)<input className={field} value={solventRatio} onChange={(e) => setSolventRatio(e.target.value)} /></label>
          )}
          <label className="text-sm">건조 도포량 (g/m²)<input className={field} value={dryGsm} onChange={(e) => setDryGsm(e.target.value)} /></label>
          <label className="text-sm">건조 후 비중<input className={field} value={coatSg} onChange={(e) => setCoatSg(e.target.value)} /></label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={useCoat} onChange={(e) => setUseCoat(e.target.checked)} />
          이 코팅층을 권취 계산에 포함
        </label>
        <div className="rounded-xl bg-white/80 p-4 text-sm space-y-1">
          <p>배합 고형분 {(mixSolids * 100).toFixed(1)}%</p>
          <p>wet {wet.toFixed(2)} g/m² · 건조 {dry.toFixed(2)} g/m²</p>
          <p>건조 두께 {dryThick.toFixed(2)} μm · 용제 {solventGsm.toFixed(2)} g/m²</p>
          <p>시간당 건조 {hourly(dry).toFixed(2)} kg/h · wet {hourly(wet).toFixed(2)} kg/h · 용제 {hourly(solventGsm).toFixed(2)} kg/h</p>
        </div>
      </section>

      <section className="card p-6 space-y-3">
        <h2 className="font-semibold">권취 결과</h2>
        <div className="flex flex-wrap gap-2">
          {([['diameter', '권취 지름'], ['length', '권취 길이'], ['weight', '제품 중량']] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setAsk(id)} className="px-3 py-1 rounded-full border text-sm" style={ask === id ? { background: '#1f7ed6', color: '#fff' } : undefined}>{label}</button>
          ))}
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-sm">원단 폭 (mm)<input className={field} value={width} onChange={(e) => setWidth(e.target.value)} /></label>
          <label className="text-sm">라인 속도 (m/min)<input className={field} value={speed} onChange={(e) => setSpeed(e.target.value)} /></label>
          {ask !== 'length' && <label className="text-sm">권취 길이 (m)<input className={field} value={length} onChange={(e) => setLength(e.target.value)} /></label>}
          {ask === 'length' && <label className="text-sm">권취 지름 (mm)<input className={field} value={diameter} onChange={(e) => setDiameter(e.target.value)} /></label>}
        </div>
        <div className="rounded-xl bg-white/80 p-4">
          <p>총 두께 {totalThick.toFixed(1)} μm · 평량 {totalGsm.toFixed(1)} g/m²</p>
          {ask === 'diameter' && <p className="text-xl font-bold mt-2">권취 지름 {rewindD.toFixed(1)} mm</p>}
          {ask === 'length' && <p className="text-xl font-bold mt-2">권취 길이 {rewindL.toFixed(1)} m</p>}
          <p className="text-xl font-bold mt-1">제품 중량 {weight.toFixed(2)} kg</p>
        </div>
      </section>
    </div>
  )
}
