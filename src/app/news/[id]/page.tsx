'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams } from 'next/navigation'

type Row = { id: string; title: string; title_ko?: string | null; published_on?: string; source_name?: string | null; source_url?: string | null; country?: string | null; topic?: string | null }
type LinkItem = { title: string; note: string; url: string }

const neighbors: Record<string, string[]> = {
  미국: ['중국', '멕시코', '한국', '독일'], 독일: ['프랑스', '이탈리아', '폴란드', '미국'], 일본: ['한국', '중국', '대만', '미국'], 한국: ['중국', '일본', '미국', '베트남'], 중국: ['한국', '일본', '대만', '베트남'], 사우디아라비아: ['중국', '인도', '한국', '미국'], 벨기에: ['독일', '프랑스', '미국', '중국'], 프랑스: ['독일', '이탈리아', '벨기에', '중국'], 이탈리아: ['독일', '프랑스', '튀르키예', '미국'], 대만: ['중국', '한국', '일본', '미국'], 베트남: ['중국', '한국', '일본', '태국'], 인도: ['중국', '사우디아라비아', '한국', '미국'], 인도네시아: ['중국', '한국', '일본', '태국'], 태국: ['중국', '일본', '베트남', '한국'], 멕시코: ['미국', '중국', '한국', '독일'], 튀르키예: ['독일', '이탈리아', '중국', '미국'], 폴란드: ['독일', '프랑스', '중국', '한국'], 브라질: ['미국', '중국', '독일', '한국'], 이집트: ['사우디아라비아', '중국', '이탈리아', '미국'], 방글라데시: ['중국', '인도', '한국', '미국'],
}

function book(query: string) { return 'https://www.google.com/search?tbm=bks&q=' + encodeURIComponent(query) }
function kindOf(title: string) {
  const text = title.toLowerCase()
  if (/미세|microplastic|gc-ms|gcms|ftir|atr-|분광|논문/.test(text)) return 'science'
  if (/어떻게|how |만들어|made|manufactur/.test(text)) return 'make'
  if (/재활용|recycl|폐기|waste/.test(text)) return 'recycle'
  if (/전력|electric|요금|power/.test(text)) return 'power'
  if (/투자|plant|증설|capacity/.test(text)) return 'invest'
  if (/규제|ban|directive|rule|법/.test(text)) return 'rule'
  if (/전쟁|분쟁|이란|중동|war|sanction|가격|비용|price|cost|상승/.test(text)) return 'price'
  return 'market'
}
function queryOf(title: string) { return encodeURIComponent(title.split(' - ')[0].slice(0, 90)) }

function detail(heading: string, kind: string, title: string, country: string, topic: string, source: string) {
  if (kind === 'price' && heading === '배경') return [
    { h: '이 기사가 말하는 일', body: `${source}는 「${title}」라고 전했습니다. 쉽게 말하면, 중동에서 분쟁이 나면서 플라스틱의 원료 값이 오를 수 있다는 기사입니다. 폴리에틸렌과 폴리프로필렌은 원유에서 나온 납사, 또는 미국 셰일가스에서 나온 에탄으로 만듭니다. 중동은 원유를 많이 수출하므로, 그곳의 분쟁은 한국 공장의 수지 구매가와 연결됩니다.` },
    { h: '예전과 어떻게 다른가', body: '1973년과 1979년은 원유 자체가 모자랐습니다. 1997년 외환위기와 2008년 금융위기는 반대로, 주문은 줄고 비싸게 산 원료가 창고에 남았습니다. 2014년 이후에는 미국이 에탄으로 폴리에틸렌을 싸게 만들기 시작해서, 미국산 폴리에틸렌과 아시아의 납사 계열 수지는 같은 날에도 다른 값으로 움직입니다. 2020년은 배의 운임, 2021년 2월은 미국 한파로 공장이 멈춘 일, 2022년은 유럽의 가스와 전기 때문에 공장이 돌아가지 못한 일입니다. 오늘의 기사는 그중에서 중동 원유 쪽에 가깝습니다.' },
  ]
  if (kind === 'price' && heading === '원인') return [
    { h: '값이 오르는 두 가지 이유', body: '첫째는 고객 주문이 늘어서 원료가 모자라는 경우입니다. 이때는 창고가 먼저 빕니다. 둘째는 주문은 그대로인데, 원유나 배가 막혀 만들 양이 줄어드는 경우입니다. 이때는 주문은 있는데 다음 배가 비어 있습니다. 이 제목은 둘째에 해당합니다. 분쟁이 길어지면 값은 더 오르고, 운송이 다시 열리면 비싸게 사 둔 수지가 창고에 남을 수 있습니다.' },
  ]
  if (kind === 'price' && heading === '한국의 대응 방향') return [
    { h: '이번 주에 확인할 세 가지', body: `첫째, 구매 담당은 우리가 사는 수지가 중동 원유에 연결된 납사 계열인지, 미국 에탄으로 만든 폴리에틸렌인지 적습니다. ${country} 기사가 미국 매체여도 한국이 사는 수지까지 같은 값이라는 뜻은 아닙니다. 둘째, 이미 계약해서 올 물량과, 아직 주문하지 않은 물량을 나눕니다. 늦출 수 있는 것은 아직 안 산 물량뿐입니다. 셋째, 영업은 이번 달 납품 단가를 고객과 조정할 수 있는 계약인지 확인합니다. 조정할 수 없으면 오른 원료 값은 공장 이익에서 빠집니다. 승인된 수지 종류를 이날 바꾸면 접착과 투명도에 불량이 납니다.` },
  ]
  if (kind === 'price' && heading === '돈의 흐름') return [
    { h: '누가 먼저 돈을 내는가', body: '필름과 포장을 만드는 공장은 수지 대금을 원료 회사에 먼저 냅니다. 고객이 주는 납품 대금은 보통 한 달 뒤에 들어옵니다. 그래서 수지 값이 오늘 올라도 납품 단가가 다음 달까지 그대로면, 그 사이 차액은 공장이 먼저 부담합니다. 기사에 나온 퍼센트는 우리 계약서의 숫자가 아닙니다. 올리기 전에 원문의 기간과 수지 이름을 확인해야 합니다.' },
  ]
  if (kind === 'price') return [
    { h: '다른 나라 기사와 어떻게 비교하나', body: '중국과 한국 기사가 같은 주에 수지 값을 말하면, 아시아의 납사 값이 함께 움직인다는 신호입니다. 독일 기사가 전기와 가스를 말하면 유럽 공장의 가동 문제이지, 중동 원유 문제와 같지 않습니다. 미국 기사만 있고 중국이 조용하면 미국 안의 일일 수 있으니, 그날로 한국 납품 단가에 옮기지 마십시오.' },
  ]
  if (kind === 'science') {
    if (heading === '배경') return [{ h: '이 글의 성격', body: `${source}의 「${title}」는 수지 가격 기사가 아닙니다. 공기 중에 떠 있는 아주 작은 플라스틱이 어떤 수지인지 실험으로 가리는 논문입니다. GC-MS는 시료를 열로 분해한 조각의 질량으로 수지 종류를 좁히고, ATR-FTIR은 적외선이 표면에서 흡수되는 파장으로 그 결과를 다시 확인합니다.` }]
    if (heading === '원인') return [{ h: '왜 이 실험인가', body: '포장과 섬유는 쓰이면서 잘게 닳아 공기 중에도 남습니다. 이 논문은 그 입자를 거미줄처럼 오래 공기를 맞은 물질에서 모아, 폴리에틸렌인지 폴리프로필렌인지 먼지인지를 구분하려 한 것입니다. 한국 공장의 재고가 모자란다는 뜻이 아닙니다.' }]
    if (heading === '한국의 대응 방향') return [{ h: '바로 할 일', body: '논문의 검출량을 수출 금지 기준으로 받지 마십시오. 유럽 고객이 분진의 수지 이름을 물으면, 슬릿 가루와 인쇄 분진이 PE인지 PP인지 PET인지 답할 시료 위치만 정해 두면 됩니다.' }]
    if (heading === '돈의 흐름') return [{ h: '돈이 나가는 곳', body: '이날의 펠릿 가격은 변하지 않습니다. 돈이 생긴다면 분석 의뢰비와, 나중에 규제가 생기면 포장 구조를 고치는 비용입니다.' }]
    return [{ h: '가격 기사와 섞지 말 것', body: `${country}의 이 실험이 독일이나 프랑스 포장 규정에 인용되기 시작하면 수출 시험이 될 수 있습니다. 같은 날의 중동 가격 기사와 한 사건으로 읽지 마십시오.` }]
  }
  const plain: Record<string, string> = {
    배경: `${source}의 「${title}」는 ${country}의 ${topic} 소식입니다. 가격 인상, 공장 증설, 전기요금, 규제, 실험 중 어디에 해당하는지 제목에서 먼저 정한 뒤에 아래를 읽으십시오.`,
    원인: '값이 오른 것인지, 규정이 바뀐 것인지, 설비가 늘어난 것인지, 전기가 비싸진 것인지를 한 가지로 적으십시오. 두 가지가 제목에 함께 있으면 어느 쪽이 먼저인지 원문에서 확인하십시오.',
    '한국의 대응 방향': '구매는 이번 주 살 수량, 영업은 이번 달 납품 단가를 올릴 수 있는지, 생산은 고객 승인이 끝난 수지인지 각각 적으십시오. 셋이 다르면 아직 대응이 아닙니다.',
    '돈의 흐름': '수지 대금은 공장이 먼저 내고, 고객 대금은 나중에 들어옵니다. 규정 변경이면 돈은 벌금보다 인쇄판과 재고 폐기, 시험비에서 먼저 나갑니다.',
    '주변국의 신호': '여러 나라가 같은 주에 가격을 말하면 원료나 운임의 공통 문제입니다. 한 나라만 말하면 그 나라의 공장, 전기, 규정입니다.',
  }
  return [{ h: '풀어 쓴 뜻', body: plain[heading] || plain['배경'] }]
}

function memo(row: Row) {
  const title = row.title_ko || row.title
  const source = row.source_name || '이 매체'
  const kind = kindOf(title)
  if (kind === 'price') {
    return [
      { h: '배경', body: `${source}가 전한 이 글은, 중동 분쟁 때문에 플라스틱 원료 값이 오를 수 있다는 기사입니다. 원유와 납사 값이 수지 구매가로 이어집니다.` },
      { h: '원인', body: '고객 주문이 늘어서가 아니라, 원유나 운송이 막혀 만들 수 있는 수지 양이 줄어들 수 있다는 뜻입니다.' },
      { h: '한국의 대응 방향', body: '아직 주문하지 않은 수지만 이번 주 구매를 조절하십시오. 이미 찍힌 납품 단가를 올릴 수 있는지는 영업이 계약서에서 확인하면 됩니다.' },
      { h: '돈의 흐름', body: '공장은 수지 값을 먼저 내고, 필름과 포장 값은 고객에게 나중에 받습니다. 그 사이 오른 값은 공장 이익에서 빠집니다.' },
      { h: '주변국의 신호', body: '중국과 한국까지 같은 주에 수지 값을 말하면 아시아 공통의 납사 문제입니다. 미국 기사만 있으면 그날로 한국 단가에 옮기지 마십시오.' },
    ]
  }
  if (kind === 'science') {
    return [
      { h: '배경', body: '수지 가격이 아니라, 공기 중 아주 작은 플라스틱이 어떤 수지인지 실험으로 가리는 논문입니다.' },
      { h: '원인', body: 'GC-MS와 ATR-FTIR을 같이 써야 폴리에틸렌, 폴리프로필렌, 먼지를 서로 잘못 부르지 않습니다.' },
      { h: '한국의 대응 방향', body: '이 검출량을 수출 금지 수치로 쓰지 마십시오. 고객이 물으면 공장 분진의 수지 이름만 답할 수 있으면 됩니다.' },
      { h: '돈의 흐름', body: '오늘 펠릿 가격과는 관계가 없습니다. 비용이 있다면 분석 의뢰비입니다.' },
      { h: '주변국의 신호', body: '유럽 포장 규정이 이 실험 방법을 인용하기 시작하면 수출 시험이 될 수 있습니다. 가격 기사와는 다른 글입니다.' },
    ]
  }
  return [
    { h: '배경', body: `${source}의 이 글이 ${row.country || '해당 국가'} ${row.topic || '분야'}에서 가격, 규정, 설비, 실험 중 무엇인지 먼저 정하는 글입니다.` },
    { h: '원인', body: '오른 이유인지, 규정이 바뀐 것인지, 설비가 늘어난 것인지를 한 가지로 적으면 다음 행동이 정해집니다.' },
    { h: '한국의 대응 방향', body: '구매 수량, 납품 단가, 승인된 수지 종류 중 이번 주에 바꿀 수 있는 것만 고르십시오.' },
    { h: '돈의 흐름', body: '수지 대금은 먼저 나가고, 고객 대금은 나중에 들어옵니다.' },
    { h: '주변국의 신호', body: '여러 나라 기사가 같은 주를 말하면 공통 문제이고, 한 나라만 말하면 그 나라의 일입니다.' },
  ]
}

function references(kind: string) {
  if (kind === 'science') return { docs: [{ title: '유럽연합 플라스틱 규정', note: '실험 논문이 나중에 규정 문장으로 이어지는지 보는 공식 페이지입니다.', url: 'https://environment.ec.europa.eu/topics/plastics_en' }] as LinkItem[], books: [{ title: 'Plastic Waste and Recycling', note: '미세플라스틱과 재활용을 공장 가격과 분리해서 보는 책입니다.', url: book('Plastic Waste and Recycling Trevor Letcher') }] }
  if (kind === 'price') return { docs: [{ title: '미국 에너지정보청 유가', note: '수지 값의 출발점인 원유 가격의 과거 통계입니다.', url: 'https://www.eia.gov/petroleum/' }] as LinkItem[], books: [{ title: 'Duncan Seddon, Petrochemical Economics', note: '납사와 에탄이 수지 값으로 바뀌는 시간을 설명하는 책입니다.', url: book('Petrochemical Economics Duncan Seddon') }] }
  return { docs: [{ title: 'Plastics Europe', note: '포장, 자동차, 건설 중 어디에 수지가 쓰이는지 보는 업계 설명입니다.', url: 'https://plasticseurope.org/' }] as LinkItem[], books: [{ title: 'Strong, Plastics: Materials and Processing', note: '수지가 필름과 부품이 되는 순서입니다.', url: book('Strong Plastics Materials and Processing') }] }
}

export default function NewsDetailPage() {
  const params = useParams()
  const id = params.id as string
  const [row, setRow] = useState<Row | null>(null)
  const [around, setAround] = useState<Row[]>([])
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [open, setOpen] = useState<string | null>(null)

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
      const { data: more } = await supabase.from('news_digests').select('id, title, title_ko, country, topic, published_on, source_name').neq('id', id).order('published_on', { ascending: false }).limit(30)
      setAround((more || []) as Row[])
    })
  }, [id])

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8"><p>관리자 또는 전문가만 볼 수 있습니다.</p></div>
  if (!row) return <p className="text-center py-10">이 글을 볼 수 없습니다.</p>

  const title = row.title_ko || row.title
  const kind = kindOf(title)
  const q = queryOf(title)
  const pool = [...around.filter((item) => item.country === row.country), row].filter((item) => item.topic === row.topic).sort((a, b) => (b.published_on || '').localeCompare(a.published_on || ''))
  const index = pool.findIndex((item) => item.id === row.id)
  const newer = index > 0 ? pool[index - 1] : null
  const older = index >= 0 && index < pool.length - 1 ? pool[index + 1] : null
  const sameKind = around.filter((item) => kindOf(item.title_ko || item.title) === kind).slice(0, 4)
  const sections = memo(row)
  const more = references(kind)
  const pastLinks = [
    { title: '이 제목의 과거 기사', url: 'https://news.google.com/search?hl=ko&gl=KR&ceid=KR:ko&q=' + q },
    { title: 'Reuters', url: 'https://www.reuters.com/site-search/?query=' + q },
  ]
  const link = 'block rounded-xl px-3 py-2 text-sm border border-[var(--border)] bg-white hover:border-[var(--accent)]'

  return (
    <div className="max-w-5xl mx-auto grid gap-4 md:grid-cols-[220px_1fr]">
      <aside className="md:sticky md:top-24 h-fit rounded-2xl border border-[var(--border)] bg-white/85 p-4 shadow-sm">
        <p className="text-lg font-medium"><span style={{ color: '#4285F4' }}>P</span><span style={{ color: '#EA4335' }}>l</span><span style={{ color: '#FBBC05' }}>a</span><span style={{ color: '#4285F4' }}>s</span><span style={{ color: '#34A853' }}>t</span><span style={{ color: '#EA4335' }}>i</span><span style={{ color: '#4285F4' }}>c</span></p>
        <p className="mt-1 text-xs text-[var(--foreground)]/50">{row.country} · {row.topic}</p>
        <nav className="mt-4 space-y-2">
          <a href="/news" className="block rounded-xl px-3 py-2 text-sm text-white" style={{ background: '#8a5a32' }}>뉴스 표로 돌아가기</a>
          <a href="/" className={link}>첫 화면</a>
          {newer && <a href={'/news/' + newer.id} className={link}>최근 글</a>}
          {older && <a href={'/news/' + older.id} className={link}>이전 글</a>}
        </nav>
      </aside>
      <article className="card p-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm mt-2">출처: {row.source_name || '원문 매체'} ({row.published_on}) · {row.country || '나라 미정'} · {row.topic || '분야 미정'}</p>
        <p className="mt-4 text-sm leading-7">아래는 이 제목이 한국에서 수지를 사서 필름이나 포장을 만드는 사람에게 무슨 뜻인지를 풀어 쓴 글입니다. 기사 문장을 그대로 번역한 것이 아니므로, 퍼센트와 회사 이름은 원문에서 확인하세요.</p>
        <div className="mt-4 rounded-xl border border-[var(--border)] bg-white/70 p-4 text-sm leading-8">
          <p className="font-semibold">이 제목을 한글로 정리하면</p>
          {kind === 'price' ? (
            <>
              <p className="mt-2">{row.source_name || '이 매체'}의 「{title}」는 중동 분쟁으로 원유와 납사 공급이 흔들리면 플라스틱 수지 구매가가 오를 수 있다는 소식입니다. 폴리에틸렌과 폴리프로필렌은 원유에서 나온 납사로 만들거나, 미국 셰일가스에서 나온 에탄으로 만듭니다. 중동 분쟁은 납사 쪽을 먼저 움직입니다. 미국 에탄으로 만든 폴리에틸렌까지 같은 폭으로 오른다는 뜻은 아닙니다.</p>
              <p className="mt-2">한국 공장에서 볼 일은 세 가지입니다. 지금 사는 수지가 납사 계열인지 에탄 계열인지, 아직 발주하지 않은 수량이 얼마인지, 이번 달 납품 단가를 고객과 바꿀 수 있는 계약인지입니다. 이미 계약된 도착분은 돌리기 어렵습니다. 단가 조정 조항이 없으면 오른 수지 값은 공장이 먼저 부담합니다. 수지 대금은 원료 회사에 먼저 나가고, 필름과 포장 대금은 고객에게 나중에 들어오기 때문입니다.</p>
              <p className="mt-2">기사에 있는 퍼센트, 회사 이름, 적용 기간은 여기에 적지 않았습니다. 그 숫자는 원문에서 확인하세요. 아래 항목은 같은 뜻을 구매, 계약, 주변 나라로 다시 나눈 것입니다.</p>
            </>
          ) : kind === 'science' ? (
            <p className="mt-2">이 글은 수지 가격이 아니라, 공기 중 아주 작은 플라스틱이 어떤 수지인지 가리는 실험입니다. GC-MS는 열로 분해한 조각의 질량으로 종류를 좁히고, ATR-FTIR은 적외선 흡수로 그 결과를 다시 확인합니다. 검출량을 수출 금지 기준으로 쓰지 마시고, 분진의 수지 이름을 고객에게 답할 수 있는지만 보면 됩니다.</p>
          ) : (
            <p className="mt-2">{row.source_name || '이 매체'}의 「{title}」가 {row.country || '해당 국가'}의 {row.topic || '분야'}에서 가격, 규정, 설비, 실험 중 무엇인지 먼저 정한 뒤 아래 항목을 읽으면 됩니다. 기사 문장은 옮기지 않았습니다.</p>
          )}
          {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-block mt-3 text-[var(--accent)]">원문 기사 읽기</a>}
        </div>
        {sections.map((section) => (
          <section key={section.h} className="mt-6">
            <button type="button" className="text-lg font-semibold" onClick={() => setOpen(open === section.h ? null : section.h)}>{section.h} <span className="text-sm font-normal text-[var(--accent)]">{open === section.h ? '접기' : '자세히'}</span></button>
            <p className="mt-2 leading-8">{section.body}</p>
            {open === section.h && <div className="mt-3 space-y-4 rounded-xl bg-white/70 p-4">{detail(section.h, kind, title, row.country || '해당 국가', row.topic || '시장', row.source_name || '원문 매체').map((block) => <div key={block.h}><h3 className="font-semibold">{block.h}</h3><p className="mt-1 leading-8">{block.body}</p></div>)}</div>}
          </section>
        ))}
        <section className="mt-8">
          <h2 className="text-lg font-semibold">같은 종류의 다른 제목</h2>
          <p className="mt-2 text-sm leading-7">가격 기사 밑에는 가격 기사만, 실험 논문 밑에는 실험 논문만 둡니다.</p>
          <div className="mt-3 space-y-2">{sameKind.map((item) => <a key={item.id} href={'/news/' + item.id} className="block text-sm">{item.published_on} · {item.country} · {item.title_ko || item.title}</a>)}{sameKind.length === 0 && <p className="text-sm">같은 종류의 저장된 제목이 아직 없습니다.</p>}</div>
        </section>
        <section className="mt-8">
          <h2 className="text-lg font-semibold">과거 기사 찾기</h2>
          <div className="mt-3 flex flex-wrap gap-2">{pastLinks.map((item) => <a key={item.title} href={item.url} target="_blank" rel="noreferrer" className="rounded-full border border-[var(--border)] px-3 py-1 text-sm">{item.title}</a>)}</div>
        </section>
        <section className="mt-8"><h2 className="text-lg font-semibold">근거로 볼 자료</h2><div className="mt-3 space-y-3">{more.docs.map((item) => <div key={item.url}><a href={item.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--accent)]">{item.title}</a><p className="text-sm mt-1">{item.note}</p></div>)}</div></section>
        <section className="mt-8"><h2 className="text-lg font-semibold">책</h2><div className="mt-3 space-y-3">{more.books.map((item) => <div key={item.title}><a href={item.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--accent)]">{item.title}</a><p className="text-sm mt-1">{item.note}</p></div>)}</div></section>
        {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-block mt-6 text-sm text-[var(--accent)]">원문 기사 보기</a>}
        <p className="mt-6 text-xs text-[var(--foreground)]/60">수정·삭제를 원하시면 asiafield@msn.com 으로 연락해 주세요.</p>
      </article>
    </div>
  )
}
