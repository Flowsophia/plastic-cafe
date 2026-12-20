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
  if (/어떻게|how |만들어|made|manufactur/.test(text)) return 'make'
  if (/재활용|recycl|greenwash|폐기|waste/.test(text)) return 'recycle'
  if (/전력|electric|요금|power/.test(text)) return 'power'
  if (/투자|plant|capacity|증설|acquisition/.test(text)) return 'invest'
  if (/규제|ban|directive|rule|법|guidance/.test(text)) return 'rule'
  if (/전쟁|분쟁|이란|중동|war|sanction|가격|비용|price|cost|상승/.test(text)) return 'price'
  return 'market'
}
function queryOf(title: string) { return encodeURIComponent(title.split(' - ')[0].slice(0, 90)) }

function detail(heading: string, kind: string, title: string, country: string, topic: string, source: string) {
  const near = (neighbors[country] || ['한국', '중국', '미국', '독일']).join(', ')
  if (heading === '배경') {
    const past: Record<string, string> = {
      price: '수지 가격의 과거는 한 줄로 이어지지 않습니다. 1973년과 1979년은 원유 자체가 부족했던 때이고, 2008년은 수요가 갑자기 사라진 때입니다. 2020년은 배는 있는데 항구가 막힌 때이고, 2022년 유럽은 가스와 전기가 화학 공장을 세운 때입니다. 2010년대 미국 셰일 에탄이 늘어난 뒤부터는 중동이 흔들려도 에탄 계열 폴리에틸렌과 나프타 계열 폴리프로필렌의 충격이 다릅니다.',
      make: '플라스틱이라는 말 전에는 재료가 따로 태어났습니다. 베이클라이트는 1907년, 저밀도 폴리에틸렌은 1933년 영국 ICI, 폴리프로필렌의 공업화는 1950년대 치글러·나타 촉매 이후입니다. 필름과 연포장이 대량이 된 것은 그 수지가 싸고 일정해진 다음입니다. 오늘의 설명 글은 그 순서를 소비자가 다시 묻기 시작한 자리입니다.',
      recycle: '재활용이 무역 조건이 된 전환점은 2018년 중국의 폐기물 수입 제한입니다. 그 전까지 상당수 선진국은 모은 플라스틱을 아시아로 보냈습니다. 2019년 바젤협약이 더러운 플라스틱 폐기물의 국가 간 이동을 조였고, 유럽의 일회용 플라스틱 규칙은 설계 단계로 질문을 올렸습니다.',
      power: '전력은 2021년 이전만 해도 가공비 바닥의 숫자였습니다. 2022년 유럽 가스 가격이 오르자 비료와 일부 화학 설비가 먼저 가동을 줄였고, 그때서야 전기가 수지와 필름의 납기와 같은 뉴스란에 올랐습니다.',
      invest: '석유화학 증설은 늘 늦게 도착합니다. 고유가 때 결정한 공장이 저유가 때 돌아 가격을 누르는 일이 반복됐습니다. 미국 에탄 크래커 붐이 대표이고, 아시아의 정제·화학 통합 단지도 같은 시차 위에 있습니다.',
      rule: '포장 규제는 매립 부족에서 시작해, 해양 폐기물 여론, 그다음 재활용 함량과 표시 의무로 옮겨 왔습니다. 나라마다 문장은 달라도 질문의 순서는 비슷합니다. 무엇을 금지하고, 무엇을 표시하고, 누가 회수 비용을 내는가.',
      market: '플라스틱 수요의 긴 배경은 포장이 음식을 멀리 나르게 하고, 자동차가 무게를 줄이고, 건설이 녹슬지 않는 관을 쓴 데 있습니다. 짧은 시황은 그 세 갈래 중 어디가 이번 분기에 멈췄는지만 말합니다.',
    }
    return [
      { h: '오늘의 제목이 놓인 자리', body: `${source}가 전한 「${title}」를 ${country}의 ${topic}으로만 보면 오늘의 문장에 갇힙니다. 배경은 이 문장이 어느 오래된 질문의 새 판인지입니다.` },
      { h: '그 전에 있었던 일', body: past[kind] || past.market },
      { h: '그래서 다르게 보는 법', body: `${country}가 원료를 공급하는 나라라면 이 글은 값의 출발이고, 공장을 들이는 나라라면 도착 비용과 가동의 이야기입니다. 한국은 둘 다와 거래하므로, 같은 제목을 수출 단가와 수입 원료에 동시에 대입하지 않는 편이 맞습니다.` },
    ]
  }
  if (heading === '원인') {
    const why: Record<string, string> = {
      price: '주문은 남아 있는데 만들거나 실어 올 물량만 줄면 가격이 오릅니다. 수요가 늘어서 오르는 것과 다릅니다. 수요 증가면 재고가 먼저 줄고, 공급 차질이면 재고는 있는데 다음 배가 비어 있습니다. 전쟁·제재·운임 제목은 대개 후자입니다. 후자는 배가 다시 움직이면 비싸게 산 재고가 남을 수 있습니다.',
      make: '설명 글의 원인은 폭발 사고가 아닙니다. 층이 여러 개인 포장을 소비자가 한 재료로 이해하려 하기 때문입니다. 대답이 수지 이름에서 끝나면, 분리 여부라는 다음 질문에 막힙니다.',
      recycle: '재생 뉴스가 나오는 직접 이유는 모자라서가 아니라, 모은 것 가운데 식품과 필름에 다시 넣을 수 있는 양이 적기 때문입니다. 세척과 냄새, 색이 비용을 만들고 그 비용이 새 수지보다 크면 의무 밖에서는 발주가 멈춥니다.',
      power: '전기요금 뉴스의 원인은 수지 수요가 아닙니다. 중합과 연신이 멈추지 않으려면 시간을 통째로 전기를 사야 하는데, 그 시간의 값이 가공비보다 커진 것입니다.',
      invest: '증설 발표의 원인은 오늘 품귀일 수도 있고, 5년 뒤 시장을 맡으려는 자본의 결정일 수도 있습니다. 발표문만 보면 둘을 구분할 수 없습니다. 어느 그레이드인지, 전력이 확보됐는지가 원인을 가릅니다.',
      rule: '규칙이 생기는 원인은 여론 하나가 아닙니다. 국내 재활용 설비가 부족한데 수입 포장만 늘면, 정부는 금지보다 함량과 표시부터 꺼냅니다. 회수 산업이 있는 나라는 비율 규제를, 없는 나라는 금지를 택하는 경우가 많습니다.',
      market: '시황의 원인은 보통 세 시계가 어긋난 결과입니다. 원료 스프레드, 브랜드 발주, 창고 재고는 같은 달에 다른 방향을 봅니다. 제목이 성장이어도 창고가 가득하면 공장 오더는 다음 달 줄어듭니다.',
    }
    return [
      { h: '무엇이 먼저 움직였나', body: why[kind] || why.market },
      { h: '이 제목에서 원인으로 보지 말 것', body: `「${title}」의 형용사는 원인이 아닙니다. ${source}가 위기, 기회, 혁신이라고 써도 확인할 사실은 ${topic}에서 물량이 줄었는지, 규칙이 바뀌었는지, 설비가 늘었는지입니다. 그 셋은 처방이 다릅니다.` },
    ]
  }
  if (heading === '한국의 대응 방향') {
    return [
      { h: '이번 주에 나누는 일', body: '구매는 이미 계약된 물량과 아직 안 산 물량만 나누십시오. 영업은 이번 달 출고 단가와 다음 분기 견적만 나누십시오. 생산은 고객 승인이 끝난 그레이드 밖으로 나가지 마십시오. 세 부서가 같은 뉴스를 읽고 다른 결정을 동시에 하면 오후에는 불량이 됩니다.' },
      { h: '이 종류의 글에서만 하는 일', body: kind === 'price' ? '스팟 구매만 이번 주 치로 줄이고, 장기 계약은 연동 조항이 있을 때만 협의하십시오.' : kind === 'rule' ? '금지 물질, 표시 문장, 재생 함량 중 바뀐 한 가지만 인쇄와 구매에 같은 문장으로 적으십시오.' : kind === 'recycle' ? '식품 포장과 산업용 필름의 시험 비율을 섞지 마십시오.' : kind === 'power' ? '전력 할증을 견적에 넣을지, 가동일을 줄일지만 정하십시오.' : kind === 'invest' ? '새 용량이 우리가 수출하는 그레이드와 같은지만 표시하고, 설비 구매는 미루십시오.' : kind === 'make' ? '층 구조와 분리 여부를 한 장으로 설명할 수 있는지 영업 자료만 고치십시오.' : '가동률과 재고, 수출 오더가 같은 방향인지 확인하기 전에는 생산계획을 바꾸지 마십시오.' },
      { h: '하지 않을 일', body: `${country} 기사 하나로 거래선을 바꾸거나 재고를 비우지 마십시오. 같은 방향의 기록이 한 번 더 남기 전에는 승인된 규격 안의 수량만 조정하는 것이 대응입니다.` },
    ]
  }
  if (heading === '돈의 흐름') {
    return [
      { h: '누가 먼저 현금을 내는가', body: '가공사는 수지 대금을 먼저 내고, 고객 돈은 마감 뒤에 받습니다. 인상이 기사에만 있고 계약에 없으면 그 사이 금액은 공장 현금에서 나갑니다. 스팟을 줄이는 일은 현금을 지키는 일이고, 연 계약을 깨는 일은 다음 성수기 물량을 파는 일입니다.' },
      { h: '이 글에서 돈이 생기는 자리', body: kind === 'rule' ? '벌금보다 인쇄판, 폐기 원단, 인증 시험이 먼저 나갑니다.' : kind === 'invest' ? '오늘의 구매 대금이 아니라 남의 설비에 묶인 돈입니다. 그 설비의 제품이 시장에 나온 뒤에야 우리 판매 단가에 영향을 줍니다.' : kind === 'power' ? '전기는 가공비에 숨어 있다가, 오르면 견적의 별도 줄이 됩니다. 고객이 그 줄을 거절하면 남기는 가동일로 조정합니다.' : kind === 'recycle' ? '재생 원료가 새 수지보다 비싸면 의무 비율까지만 현금이 나가고, 나머지는 새 수지로 남습니다.' : '운임과 관세가 가격 안에 있는지가 현금의 크기를 바꿉니다. 공장도 가격과 한국 도착 가격을 같은 숫자로 보면 운임을 두 번 계산하거나 한 번도 계산하지 않습니다.' },
    ]
  }
  return [
    { h: '옆 나라가 다른 말을 하면', body: `${near}가 오늘 ${country}와 다른 제목을 달고 있으면, 하나의 세계 가격이 아닙니다. ${country}만의 설비, 규제, 전력일 수 있습니다. 여러 나라가 비용이나 가동을 같이 말하면 원료나 운임 쪽을 먼저 보십시오.` },
    { h: '나라마다 보는 창', body: '중국과 한국 제목은 아시아의 나프타와 가공 오더를, 독일과 프랑스 제목은 유럽의 에너지와 규칙을, 멕시코 제목은 미국 공장이 가까운 수요를 어디로 돌리는지를 보여 줍니다. 산유국 제목은 수출 원료의 여유를, 베트남·인도·인도네시아 제목은 공장을 새로 들이는 쪽의 수입 수요를 보여 줍니다.' },
    { h: '대조하는 법', body: `아래 저장 제목 가운데 ${topic}과 같은 분야의 것만 먼저 읽고, 단어가 달라도 전력·규제·증설은 ${topic}의 납기를 바꿀 수 있으니 그다음으로 보십시오. 같은 해석 문장을 나라 수만큼 반복하지 마십시오.` },
  ]
}

function memo(row: Row) {
  const title = row.title_ko || row.title
  const country = row.country || '해당 국가'
  const topic = row.topic || '시장'
  const lines = [
    `${country} ${topic}에서 「${title}」가 어떤 오래된 질문의 새 판인지 봅니다.`,
    '수요가 늘어서인지, 물량이 막혀서인지, 규칙이나 전기나 설비가 바뀌어서인지를 나눕니다.',
    '구매와 영업과 생산이 이번 주에 서로 다른 일을 하지 않게 나눕니다.',
    '기사 속 숫자와, 우리 계약에서 실제로 먼저 나가는 현금을 분리합니다.',
    '옆 나라가 같은 말인지 다른 말인지로, 한 나라 사건인지 공통 충격인지 봅니다.',
  ]
  return ['배경', '원인', '한국의 대응 방향', '돈의 흐름', '주변국의 신호'].map((h, index) => ({ h, body: lines[index] }))
}

function references(kind: string, topic: string) {
  const docs: Record<string, LinkItem[]> = {
    make: [{ title: 'Plastics Europe, 플라스틱이 만들어지는 과정', note: '원료에서 제품까지의 공개 설명입니다.', url: 'https://plasticseurope.org/plastics-explained/' }],
    recycle: [{ title: 'Ellen MacArthur Foundation, New Plastics Economy', note: '회수와 설계를 같이 보는 자료입니다.', url: 'https://www.ellenmacarthurfoundation.org/the-new-plastics-economy-rethinking-the-future-of-plastics' }],
    power: [{ title: 'IEA, 화학산업과 에너지', note: '전력과 화학 생산을 같이 봅니다.', url: 'https://www.iea.org/energy-system/industry/chemicals' }],
    invest: [{ title: 'OECD, Global Plastics Outlook', note: '용량 뉴스 전에 볼 긴 수급입니다.', url: 'https://www.oecd.org/en/publications/global-plastics-outlook_de747aef-en.html' }],
    rule: [{ title: 'European Commission, Plastics', note: '유럽 규칙의 공식 페이지입니다.', url: 'https://environment.ec.europa.eu/topics/plastics_en' }],
    price: [{ title: 'IEA, 화학산업과 에너지', note: '원료와 에너지가 가격으로 가는 경로입니다.', url: 'https://www.iea.org/energy-system/industry/chemicals' }],
    market: [{ title: 'Plastics Europe', note: '포장·자동차·건설 수요를 나눕니다.', url: 'https://plasticseurope.org/' }],
  }
  const books: Record<string, LinkItem[]> = {
    make: [{ title: 'Strong, Plastics: Materials and Processing', note: '가공 순서의 교과서입니다.', url: book('Strong Plastics Materials and Processing') }],
    recycle: [{ title: 'Letcher 편, Plastic Waste and Recycling', note: '회수의 한계를 다룹니다.', url: book('Plastic Waste and Recycling Trevor Letcher') }],
    power: [{ title: 'Robin Kent, Energy Management in Plastics Processing', note: '공장 전기와 원가입니다.', url: book('Energy Management in Plastics Processing Robin Kent') }],
    invest: [{ title: 'Duncan Seddon, Petrochemical Economics', note: '증설과 가격의 시차입니다.', url: book('Petrochemical Economics Duncan Seddon') }],
    rule: [{ title: 'Wagner, Multilayer Flexible Packaging', note: '규제가 층에 닿는 자리입니다.', url: book('Multilayer Flexible Packaging Wagner') }],
    price: [{ title: 'Duncan Seddon, Petrochemical Economics', note: '원료 경제와 수지 가격입니다.', url: book('Petrochemical Economics Duncan Seddon') }],
    market: [{ title: 'Crawford, Plastics Engineering', note: '시황을 가공과 연결합니다.', url: book('Crawford Plastics Engineering') }],
  }
  const extra = topic === '필름' || topic === '연포장' ? [{ title: 'Kanai, Campbell, Film Processing', note: '필름 공정입니다.', url: book('Film Processing Kanai Campbell') }] : []
  return { docs: docs[kind] || docs.market, books: [...extra, ...(books[kind] || books.market)].slice(0, 2) }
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
      const { data: more } = await supabase.from('news_digests').select('id, title, title_ko, country, topic, published_on, source_name, source_url').neq('id', id).order('published_on', { ascending: false }).limit(80)
      setAround((more || []) as Row[])
    })
  }, [id])

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8"><p>관리자 또는 전문가만 볼 수 있습니다.</p></div>
  if (!row) return <p className="text-center py-10">이 글을 볼 수 없습니다.</p>

  const title = row.title_ko || row.title
  const kind = kindOf(title)
  const q = queryOf(title)
  const near = neighbors[row.country || ''] || []
  const pool = [...around.filter((item) => item.country === row.country), row].filter((item) => item.topic === row.topic).sort((a, b) => (b.published_on || '').localeCompare(a.published_on || ''))
  const index = pool.findIndex((item) => item.id === row.id)
  const newer = index > 0 ? pool[index - 1] : null
  const older = index >= 0 && index < pool.length - 1 ? pool[index + 1] : null
  const history = around.filter((item) => (item.country === row.country || item.topic === row.topic) && (item.published_on || '') <= (row.published_on || '')).slice(0, 6)
  const others = around.filter((item) => item.country === row.country && item.topic !== row.topic && around.findIndex((candidate) => candidate.topic === item.topic && candidate.country === item.country) === around.indexOf(item)).slice(0, 6)
  const sections = memo(row)
  const more = references(kind, row.topic || '')
  const pastLinks = [
    { title: 'Google 뉴스에서 과거 기사', url: 'https://news.google.com/search?hl=ko&gl=KR&ceid=KR:ko&q=' + q },
    { title: 'Reuters 검색', url: 'https://www.reuters.com/site-search/?query=' + q },
    { title: 'AP 검색', url: 'https://apnews.com/search?q=' + q },
    { title: 'Plastics Today 검색', url: 'https://www.plasticstoday.com/?s=' + q },
  ]
  const link = 'block rounded-xl px-3 py-2 text-sm border border-[var(--border)] bg-white hover:border-[var(--accent)]'

  return (
    <div className="max-w-5xl mx-auto grid gap-4 md:grid-cols-[220px_1fr]">
      <aside className="md:sticky md:top-24 h-fit rounded-2xl border border-[var(--border)] bg-white/85 p-4 shadow-sm">
        <p className="text-lg font-medium tracking-tight"><span style={{ color: '#4285F4' }}>P</span><span style={{ color: '#EA4335' }}>l</span><span style={{ color: '#FBBC05' }}>a</span><span style={{ color: '#4285F4' }}>s</span><span style={{ color: '#34A853' }}>t</span><span style={{ color: '#EA4335' }}>i</span><span style={{ color: '#4285F4' }}>c</span></p>
        <p className="mt-1 text-xs text-[var(--foreground)]/50">{row.country} · {row.topic}</p>
        <nav className="mt-4 space-y-2">
          <a href="/news" className="block rounded-xl px-3 py-2 text-sm text-white" style={{ background: '#8a5a32' }}>뉴스 표로 돌아가기</a>
          <a href="/" className={link}>첫 화면</a>
          {newer && <a href={'/news/' + newer.id} className={link}>최근 뉴스로</a>}
          {older && <a href={'/news/' + older.id} className={link}>이전 뉴스로</a>}
        </nav>
        {others.length > 0 && <div className="mt-4 border-t border-[var(--border)] pt-3"><p className="text-xs text-[var(--foreground)]/50 mb-2">이 나라의 다른 분야</p>{others.map((item) => <a key={item.id} href={'/news/' + item.id} className="block py-1 text-sm hover:text-[var(--accent)]">{item.topic}</a>)}</div>}
      </aside>
      <article className="card p-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm mt-2">출처: {row.source_name || '원문 매체'} ({row.published_on}) · {row.country || '나라 미정'} · {row.topic || '분야 미정'}</p>
        <p className="mt-4 text-sm text-[var(--foreground)]/70">항목마다 다른 관점만 열립니다. 같은 문장을 반복하지 않습니다. 숫자와 인용은 원문에서 확인하세요.</p>
        {sections.map((section) => (
          <section key={section.h} className="mt-6">
            <button type="button" className="text-lg font-semibold" onClick={() => setOpen(open === section.h ? null : section.h)}>{section.h} <span className="text-sm font-normal text-[var(--accent)]">{open === section.h ? '접기' : '자세히'}</span></button>
            <p className="mt-2 leading-8">{section.body}</p>
            {open === section.h && (
              <div className="mt-3 space-y-4 rounded-xl bg-white/70 p-4">
                {detail(section.h, kind, title, row.country || '해당 국가', row.topic || '시장', row.source_name || '원문 매체').map((block) => (
                  <div key={block.h}><h3 className="font-semibold">{block.h}</h3><p className="mt-1 leading-8">{block.body}</p></div>
                ))}
              </div>
            )}
          </section>
        ))}
        <section className="mt-8">
          <h2 className="text-lg font-semibold">이 일이 있기 전의 기사</h2>
          <p className="mt-2 text-sm">여기에 저장해 둔 앞선 제목과, 같은 주제를 전문 뉴스에서 과거로 찾는 길입니다.</p>
          <div className="mt-3 flex flex-wrap gap-2">{pastLinks.map((item) => <a key={item.title} href={item.url} target="_blank" rel="noreferrer" className="rounded-full border border-[var(--border)] px-3 py-1 text-sm">{item.title}</a>)}</div>
          <div className="mt-4 space-y-2">
            {history.map((item) => <div key={item.id}><a href={'/news/' + item.id} className="text-sm font-medium">{item.published_on} · {item.country} {item.topic} · {item.title_ko || item.title}</a></div>)}
            {history.length === 0 && <p className="text-sm">아직 이 나라·분야로 저장된 이전 제목이 없습니다. 위 검색으로 과거 기사를 보면 됩니다.</p>}
          </div>
        </section>
        <section className="mt-8"><h2 className="text-lg font-semibold">관련 자료</h2><div className="mt-3 space-y-3">{more.docs.map((item) => <div key={item.url}><a href={item.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--accent)]">{item.title}</a><p className="text-sm mt-1">{item.note}</p></div>)}</div></section>
        <section className="mt-8"><h2 className="text-lg font-semibold">함께 볼 책</h2><div className="mt-3 space-y-3">{more.books.map((item) => <div key={item.title}><a href={item.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--accent)]">{item.title}</a><p className="text-sm mt-1">{item.note}</p></div>)}</div></section>
        {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-block mt-6 text-sm text-[var(--accent)]">원문 기사 보기</a>}
        <p className="mt-6 text-xs text-[var(--foreground)]/60">수정·삭제를 원하시면 asiafield@msn.com 으로 연락해 주세요.</p>
      </article>
    </div>
  )
}
