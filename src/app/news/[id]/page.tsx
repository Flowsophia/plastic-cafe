'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams } from 'next/navigation'

type Row = { id: string; title: string; title_ko?: string | null; summary?: string | null; published_on?: string; source_name?: string | null; source_url?: string | null; country?: string | null; topic?: string | null; audience?: string | null }

const neighbors: Record<string, string[]> = {
  미국: ['중국', '멕시코', '한국', '독일'],
  독일: ['프랑스', '이탈리아', '폴란드', '미국'],
  일본: ['한국', '중국', '대만', '미국'],
  한국: ['중국', '일본', '미국', '베트남'],
  중국: ['한국', '일본', '대만', '베트남'],
  사우디아라비아: ['중국', '인도', '한국', '미국'],
  벨기에: ['독일', '프랑스', '미국', '중국'],
  프랑스: ['독일', '이탈리아', '벨기에', '중국'],
  이탈리아: ['독일', '프랑스', '튀르키예', '미국'],
  대만: ['중국', '한국', '일본', '미국'],
  베트남: ['중국', '한국', '일본', '태국'],
  인도: ['중국', '사우디아라비아', '한국', '미국'],
  인도네시아: ['중국', '한국', '일본', '태국'],
  태국: ['중국', '일본', '베트남', '한국'],
  멕시코: ['미국', '중국', '한국', '독일'],
  튀르키예: ['독일', '이탈리아', '중국', '미국'],
  폴란드: ['독일', '프랑스', '중국', '한국'],
  브라질: ['미국', '중국', '독일', '한국'],
  이집트: ['사우디아라비아', '중국', '이탈리아', '미국'],
  방글라데시: ['중국', '인도', '한국', '미국'],
}

function kindOf(title: string) {
  const text = title.toLowerCase()
  if (/어떻게|how |만들어|made|manufactur/.test(text)) return 'make'
  if (/재활용|recycl|greenwash|폐기|waste/.test(text)) return 'recycle'
  if (/전력|electric|요금|power/.test(text)) return 'power'
  if (/투자|plant|capacity|증설|acquisition/.test(text)) return 'invest'
  if (/규제|ban|directive|rule|법|guidance/.test(text)) return 'rule'
  if (/전쟁|분쟁|이란|중동|war|sanction|가격|비용|price|cost|상승/.test(text)) return 'price'
  return 'market'
}

function memo(row: Row, around: Row[]) {
  const title = row.title_ko || row.title
  const country = row.country || '해당 국가'
  const topic = row.topic || '시장'
  const source = row.source_name || '원문 매체'
  const kind = kindOf(title)
  const near = neighbors[country] || ['한국', '중국', '미국', '독일']
  const heard = around.filter((item) => near.includes(item.country || '')).slice(0, 3)
  const heardText = heard.length
    ? heard.map((item) => `${item.country} ${item.topic}에는 「${item.title_ko || item.title}」가 같은 시기에 올라와 있습니다. 문장은 달라도 ${country}의 ${topic}이 그 나라의 주문, 규제, 가동률과 같이 움직이는지 대조할 만합니다.`).join(' ')
    : `${near.join(', ')}쪽 기록이 아직 적어, 이번 글을 그 나라 전체의 방향이라고 확정하기는 이릅니다. 다음 아침에 같은 칸을 다시 보는 것이 맞습니다.`

  const background: Record<string, string> = {
    make: `「${title}」는 오늘의 시세가 아니라 제조 순서를 묻는 글입니다. ${source}가 이 질문을 ${country}의 ${topic} 자리에서 꺼낸 이유는, 수지 이름만으로는 제품의 출발점을 설명할 수 없게 되었기 때문입니다. 가스나 납사에서 단량체를 만들고, 중합으로 펠릿이 된 뒤에야 필름과 부품이 됩니다. 이 순서를 구매자가 묻기 시작하면 설명 글은 홍보가 아니라 거래 조건이 됩니다.`,
    recycle: `「${title}」는 버려진 플라스틱을 다시 원료로 볼 것인지를 다루는 글입니다. ${country}의 ${topic}에서 재활용이 언급되면, 관심사는 분리배출 구호가 아니라 재생 펠릿의 품질, 식품 포장에 쓸 수 있는지, 새 수지보다 비싼지입니다. ${source}의 이번 제목은 그 세 가지 중 어디가 막혔는지를 읽어야 하는 글입니다.`,
    power: `「${title}」는 수지 시세보다 공장의 전력 비용을 먼저 보여주는 글입니다. ${country}에서 전기요금이 움직이면 중합과 압출, 코팅의 가동시간이 같이 움직입니다. ${topic} 뉴스로 보이더라도 실제 압박은 에너지 단가인 경우가 많습니다. ${source}가 전한 제목은 생산량보다 킬로와트당 원가가 견디는지를 묻습니다.`,
    invest: `「${title}」는 오늘 출하된 물량이 아니라, 앞으로 생길 설비를 말하는 글입니다. ${country}의 ${topic} 투자는 착공과 상업 가동 사이에 시간이 있습니다. ${source}의 발표를 현재 가격 하락으로 바로 번역하면 안 되고, 어느 수지인지, 어느 지역 수요를 노리는지를 구분해야 합니다.`,
    rule: `「${title}」는 가격보다 규칙의 변화를 다루는 글입니다. ${country}의 ${topic} 규제는 금지 목록, 재생 원료 비율, 표시 의무처럼 설계 자체를 바꿉니다. ${source}가 전한 이번 규칙은 누가 비용을 부담하는지가 핵심입니다. 원료사인지, 포장사를 고르는 브랜드인지, 수입품을 검사하는 나라인지에 따라 한국 수출의 대응이 달라집니다.`,
    price: `「${title}」는 ${country}의 ${topic} 비용이 외부 충격으로 흔들린다는 글입니다. 중동 정세, 제재, 운임, 정기보수는 펠릿 가격에 먼저 들어오고, 필름과 포장 견적에는 늦게 들어옵니다. ${source}의 제목이 가리키는 것은 일시적인 소동이 아니라, 계약 단가를 언제 고칠지의 문제입니다.`,
    market: `「${title}」는 ${country} ${topic}의 수급이 어느 쪽으로 기우는지 보여주는 글입니다. ${source}의 표현이 낙관이든 경고든, 확인할 일은 가동률과 재고, 수출 오더가 같은 방향인지입니다. 한 문장의 전망만으로 구매를 바꾸기보다, 그 전망이 원료인지 가공인지 소비인지를 나누는 것이 먼저입니다.`,
  }

  const cause: Record<string, string> = {
    make: `이런 글이 나오는 이유는 사고가 터져서가 아닙니다. 만드는 과정이 규제와 표시의 범위가 되었기 때문입니다. 소비자는 이제 포장재가 PE인지 PP인지, 복합 필름인지, 분리가 되는지를 같은 질문으로 묶습니다. 한국 가공사가 중합 이전은 수지 회사의 일이라고 선을 그으면, 해외 브랜드의 질문서와 답이 어긋납니다.`,
    recycle: `재생 원료 뉴스는 수집량이 아니라 선별과 세척, 그리고 어떤 제품에 다시 넣을 수 있는지에서 막히는 경우가 많습니다. 식품 접촉, 냄새, 색, 물성 편차가 남으면 브랜드가 새 수지를 다시 섞게 되고, 그때 재활용률 목표는 비용으로 바뀝니다. 이번 제목도 회수 실적보다 그 품질의 문을 통과했는지를 봐야 합니다.`,
    power: `전력 뉴스가 플라스틱에 닿는 이유는 중합과 연신이 전기를 많이 쓰기 때문입니다. 요금이 오르면 노후 라인부터 가동을 줄이고, 그 공백을 수입 필름이나 수입 펠릿이 채웁니다. 반대로 요금이 낮아 보여도 피크 시간 제한이 있으면 후육 제품과 장폭 라인의 납기부터 흔들립니다.`,
    invest: `증설 발표의 실제 원인은 현재의 부족일 수도 있고, 수출 시장을 미리 선점하려는 것일 수도 있습니다. 발표 용량이 커도 인허가, 전력, 부두, 하류 고객이 없으면 가동은 늦어집니다. 그래서 투자 기사는 용량 숫자보다 어떤 그레이드를 Whom, 어느 지역에 팔려는 글인지를 읽는 편이 정확합니다.`,
    rule: `규제는 환경 여론만으로 생기지 않습니다. 수입품과 자국 산업, 재활용 인프라의 형편이 함께 작용합니다. 금지에 가까운 규칙은 대체 재질 비용을 올리고, 비율 규제는 재생 원료 구매 계약을 만듭니다. 이번 제목도 처벌인지, 표시인지, 함량인지에 따라 견적서가 달라집니다.`,
    price: `가격이 튀는 이유는 수요가 늘어서가 아니라 만들 수 있는 물량이 줄어서인 경우가 많습니다. 원료 공장이 멈추거나 운임이 막히면, 가공사의 수주는 그대로인데 펠릿만 비싸집니다. 제목에 비율이 있어도 그 숫자는 이 메모가 다시 보증하지 않습니다. 계약에 반영하기 전에는 원문의 기간과 수지 종류를 확인해야 합니다.`,
    market: `시장 글의 원인은 보통 한 가지가 아닙니다. 원료 스프레드, 브랜드의 발주, 유통 재고가 서로 다른 속도로 움직입니다. 제목이 성장이라고 해도 물량이 늘고 가격이 빠질 수 있고, 제목이 둔화라고 해도 특수 필름은 빠듯할 수 있습니다. 분야를 ${topic}으로 좁혀 읽는 이유가 여기에 있습니다.`,
  }

  const korea: Record<string, string> = {
    make: `한국 회사는 이 질문을 받으면 수지 등급, 층 구조, 첨가제, 재활용 표시를 한 장으로 설명할 수 있어야 합니다. 복합 필름이면 어떤 층이 분리가 안 되는지를 숨기지 않는 편이 이후의 감점보다 낫습니다. 영업 자료에 제조 순서를 넣어 두면, 같은 질문이 유럽과 미국 고객에게서 다시 와도 답의 결이 흔들리지 않습니다.`,
    recycle: `한국 대응은 재생 원료를 당장 전량 교체하는 것이 아니라, 어느 제품에 몇 퍼센트까지 넣을 수 있는지 시험 범위를 정하는 일입니다. 식품 포장과 산업용 필름을 같은 기준으로 보면 둘 다 실패합니다. 고객이 증빙을 요구하면 회수 사진이 아니라 물성 데이터와 공급사 이름을 준비하는 쪽이 거래에 남습니다.`,
    power: `국내 공장도 전력 단가를 가공비와 분리해 보고 있어야 합니다. ${country}의 전기요금이 오르면 그 나라발 필름과 시트의 납기가 먼저 밀리고, 한국 대체 생산을 찾는 문의가 뒤따릅니다. 수주를 받을 때는 전력 할증을 견적에 넣을 수 있는지를 미리 정해 두는 것이 맞습니다.`,
    invest: `한국이 볼 일은 증설 뉴스에 편승해 설비를 따라 사는 것이 아닙니다. 그 물량이 한국이 수출하는 필름, 포장, 부품과 같은 그레이드인지를 보는 일입니다. 같은 그레이드면 1년 뒤 가격 협상에서 고객이 그 증설을 근거로 인하를 요구합니다. 다른 그레이드면 오히려 그 나라의 범용 수지가 풀리면서 특수 제품의 여유는 남을 수 있습니다.`,
    rule: `한국 수출은 상대국 규칙을 라벨과 층 구조에 반영해야 합니다. 영업이 규칙을 나중에 들으면 금형, 인쇄, 원단 재고가 먼저 손실이 됩니다. ${country}의 이번 제목을 담당 고객의 포장 규격과 나란히 두고, 금지 물질과 표시 문구, 재생 함량 중 어디가 바뀌는지 한 줄로 적어 두는 것이 실제 대응입니다.`,
    price: `한국 가공사는 재고 주수와 판매 단가의 수정 시점을 같이 봐야 합니다. 원료가 먼저 오르고 납품가는 다음 분기라면 그 사이 마진이 줄어듭니다. 급하다고 그레이드를 바꾸면 필름의 씰과 투명, 고객 승인이 깨집니다. 같은 방향의 소식이 한 번 더 나오기 전에는 스팟 구매만 줄이고, 장기 계약의 조정 조항을 확인하는 편이 안전합니다.`,
    market: `한국은 ${country}를 경쟁자이자 고객으로 동시에 봐야 합니다. 그 나라 수요가 줄면 수출 단가가 약해지고, 그 나라 공급이 줄면 국내 가공의 대체 주문이 늘어납니다. 이번 제목이 어느 쪽인지 정하기 전에는 생산계획을 바꾸지 않는 것이 맞습니다.`,
  }

  const money: Record<string, string> = {
    make: `설명 글은 그날의 펠릿 가격을 바꾸지 않습니다. 다만 성분 공개와 단일 재질 요구가 따라오면, 복합 구조에서 벌던 가공비가 줄고 재질을 단순화하는 비용이 생깁니다. 돈은 원료사에서 가공사로, 다시 브랜드의 포장 규격으로 이동합니다.`,
    recycle: `재생 원료는 수집 비용, 선별 비용, 그리고 새 수지와의 가격 차이로 돈이 움직입니다. 재생 펠릿이 새 수지보다 비싸면 브랜드는 의무 비율까지만 사고, 그 이상은 미룹니다. 의무가 없으면 가격이 싼 쪽으로 발주가 돌아갑니다.`,
    power: `전기요금은 가공비 안에 숨어 있다가, 오르면 견적서의 별도 항목이 됩니다. 고객이 그 항목을 거절하면 공장의 마진이 먼저 줄고, 다음으로 가동일이 줄어듭니다. 전력 계약이 긴 회사와 스팟 전력을 사는 회사는 같은 뉴스에도 견디지 못하는 기간이 다릅니다.`,
    invest: `투자 발표의 돈은 오늘의 구매 대금을 움직이는 돈이 아닙니다. 설비와 부지, 전력 계약에 묶이는 돈입니다. 그 돈이 실제 펠릿과 필름으로 나오는 시점에야 시장 가격이 영향을 받습니다. 그 전에 주가나 발표만 보고 재고를 크게 줄이면, 오히려 납기를 놓칠 수 있습니다.`,
    rule: `규칙이 바뀌면 돈은 벌금보다 설계 변경, 재고 폐기, 인증 시험에서 나갑니다. 새 규격에 맞는 원단을 먼저 가진 회사가 그 비용을 단가에 넣을 수 있고, 늦게 바꾼 회사는 폐기 비용만 남습니다.`,
    price: `돈이 막히는 자리는 가공사입니다. 원료 대금을 먼저 내고, 납품 대금은 나중에 받습니다. 가격 급등 뉴스가 계약에 반영되기 전의 몇 주가 가장 얇습니다. 고객에게 조정 조항이 없으면 그 기간의 차액은 공장 마진에서 빠집니다.`,
    market: `시장 전망의 돈은 재고입니다. 전망이 좋은데 실제 발주가 늦으면 원료 재고가 자금을 묶고, 전망이 나쁜데 고객 오더가 남아 있으면 오히려 낮은 가격의 원료를 살 기회가 됩니다. 제목의 분위기와 통장의 출금 시점을 분리해 봐야 합니다.`,
  }

  return [
    { h: '배경', body: background[kind] },
    { h: '원인', body: cause[kind] },
    { h: '한국의 대응 방향', body: korea[kind] },
    { h: '돈의 흐름', body: money[kind] },
    { h: '주변국의 신호', body: `${country}와 나란히 볼 나라는 ${near.join(', ')}입니다. ${heardText}` },
  ]
}

export default function NewsDetailPage() {
  const params = useParams()
  const id = params.id as string
  const [row, setRow] = useState<Row | null>(null)
  const [around, setAround] = useState<Row[]>([])
  const [allowed, setAllowed] = useState<boolean | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setAllowed(false)
      const { data: profile } = await supabase.from('profiles').select('approved, is_admin, member_level').eq('id', data.user.id).single()
      const ok = !!profile?.is_admin || (!!profile?.approved && profile?.member_level === 'expert')
      setAllowed(ok)
      if (!ok) return
      const { data: news } = await supabase.from('news_digests').select('*').eq('id', id).single()
      setRow(news as Row)
      if (!news) return
      const { data: more } = await supabase.from('news_digests').select('id, title, title_ko, country, topic, published_on').neq('id', id).order('published_on', { ascending: false }).limit(80)
      setAround((more || []) as Row[])
    })
  }, [id])

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8"><p>관리자 또는 전문가만 볼 수 있습니다.</p></div>
  if (!row) return <p className="text-center py-10">이 글을 볼 수 없습니다.</p>

  const pool = [...around.filter((item) => item.country === row.country), row].filter((item) => item.topic === row.topic).sort((a, b) => (b.published_on || '').localeCompare(a.published_on || ''))
  const index = pool.findIndex((item) => item.id === row.id)
  const newer = index > 0 ? pool[index - 1] : null
  const older = index >= 0 && index < pool.length - 1 ? pool[index + 1] : null
  const others = around.filter((item) => item.country === row.country && item.topic !== row.topic && around.findIndex((candidate) => candidate.country === item.country && candidate.topic === item.topic) === around.indexOf(item)).slice(0, 6)
  const sections = memo(row, around)
  const link = 'block rounded-xl px-3 py-2 text-sm border border-[var(--border)] bg-white hover:border-[var(--accent)]'

  return (
    <div className="max-w-5xl mx-auto grid gap-4 md:grid-cols-[220px_1fr]">
      <aside className="md:sticky md:top-24 h-fit rounded-2xl border border-[var(--border)] bg-white/85 p-4 shadow-sm">
        <p className="text-lg font-medium tracking-tight">
          <span style={{ color: '#4285F4' }}>P</span><span style={{ color: '#EA4335' }}>l</span><span style={{ color: '#FBBC05' }}>a</span><span style={{ color: '#4285F4' }}>s</span><span style={{ color: '#34A853' }}>t</span><span style={{ color: '#EA4335' }}>i</span><span style={{ color: '#4285F4' }}>c</span>
        </p>
        <p className="mt-1 text-xs text-[var(--foreground)]/50">{row.country} · {row.topic}</p>
        <nav className="mt-4 space-y-2">
          <a href="/news" className="block rounded-xl px-3 py-2 text-sm text-white" style={{ background: '#8a5a32' }}>뉴스 표로 돌아가기</a>
          <a href="/" className={link}>첫 화면</a>
          {newer && <a href={'/news/' + newer.id} className={link}>최근 뉴스로</a>}
          {older && <a href={'/news/' + older.id} className={link}>이전 뉴스로</a>}
        </nav>
        {others.length > 0 && (
          <div className="mt-4 border-t border-[var(--border)] pt-3">
            <p className="text-xs text-[var(--foreground)]/50 mb-2">이 나라의 다른 분야</p>
            {others.map((item) => <a key={item.id} href={'/news/' + item.id} className="block py-1 text-sm hover:text-[var(--accent)]">{item.topic}</a>)}
          </div>
        )}
      </aside>
      <article className="card p-6">
        <h1 className="text-2xl font-bold">{row.title_ko || row.title}</h1>
        <p className="text-sm mt-2">출처: {row.source_name || '원문 매체'} ({row.published_on}) · {row.country || '나라 미정'} · {row.topic || '분야 미정'}</p>
        <p className="mt-4 text-sm text-[var(--foreground)]/70">아래는 기사 전문의 번역이 아닙니다. 이 제목이 한국 플라스틱 거래에서 어떤 의미인지를 제목의 성격에 맞춰 정리한 검토입니다. 수치와 인용은 원문에서 확인하세요.</p>
        {sections.map((section) => (
          <section key={section.h} className="mt-6">
            <h2 className="text-lg font-semibold">{section.h}</h2>
            <p className="mt-2 leading-8">{section.body}</p>
          </section>
        ))}
        {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-block mt-6 text-sm text-[var(--accent)]">원문 기사 보기</a>}
        <p className="mt-6 text-xs text-[var(--foreground)]/60">수정·삭제를 원하시면 asiafield@msn.com 으로 연락해 주세요.</p>
      </article>
    </div>
  )
}
