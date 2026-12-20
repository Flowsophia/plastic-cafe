'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams } from 'next/navigation'

type Row = { id: string; title: string; title_ko?: string | null; summary?: string | null; published_on?: string; source_name?: string | null; source_url?: string | null; country?: string | null; topic?: string | null; audience?: string | null }
type LinkItem = { title: string; note: string; url: string }

const neighbors: Record<string, string[]> = {
  미국: ['중국', '멕시코', '한국', '독일'], 독일: ['프랑스', '이탈리아', '폴란드', '미국'], 일본: ['한국', '중국', '대만', '미국'], 한국: ['중국', '일본', '미국', '베트남'], 중국: ['한국', '일본', '대만', '베트남'], 사우디아라비아: ['중국', '인도', '한국', '미국'], 벨기에: ['독일', '프랑스', '미국', '중국'], 프랑스: ['독일', '이탈리아', '벨기에', '중국'], 이탈리아: ['독일', '프랑스', '튀르키예', '미국'], 대만: ['중국', '한국', '일본', '미국'], 베트남: ['중국', '한국', '일본', '태국'], 인도: ['중국', '사우디아라비아', '한국', '미국'], 인도네시아: ['중국', '한국', '일본', '태국'], 태국: ['중국', '일본', '베트남', '한국'], 멕시코: ['미국', '중국', '한국', '독일'], 튀르키예: ['독일', '이탈리아', '중국', '미국'], 폴란드: ['독일', '프랑스', '중국', '한국'], 브라질: ['미국', '중국', '독일', '한국'], 이집트: ['사우디아라비아', '중국', '이탈리아', '미국'], 방글라데시: ['중국', '인도', '한국', '미국'],
}

function book(query: string) {
  return 'https://www.google.com/search?tbm=bks&q=' + encodeURIComponent(query)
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

function references(kind: string, topic: string) {
  const docs: Record<string, LinkItem[]> = {
    make: [
      { title: 'Plastics Europe, 플라스틱이 만들어지는 과정', note: '원료에서 제품까지 공개된 업계 설명입니다. 제조 질문을 받은 영업 자료와 대조하기 좋습니다.', url: 'https://plasticseurope.org/plastics-explained/' },
      { title: 'IEA, 화학산업과 에너지', note: '중합과 원료 생산이 에너지를 얼마나 쓰는지를 보는 공개 자료입니다.', url: 'https://www.iea.org/energy-system/industry/chemicals' },
    ],
    recycle: [
      { title: 'Ellen MacArthur Foundation, New Plastics Economy', note: '재활용을 구호가 아니라 설계와 회수, 재사용의 조건으로 정리한 자료입니다.', url: 'https://www.ellenmacarthurfoundation.org/the-new-plastics-economy-rethinking-the-future-of-plastics' },
      { title: 'OECD, Global Plastics Outlook', note: '폐기와 재활용, 원료 사용량이 나라마다 어떻게 다른지 보는 공개 보고서입니다.', url: 'https://www.oecd.org/en/publications/global-plastics-outlook_de747aef-en.html' },
    ],
    power: [
      { title: 'IEA, 화학산업과 에너지', note: '전력과 원료 비용이 화학·플라스틱 생산에 어떻게 연결되는지 보는 자료입니다.', url: 'https://www.iea.org/energy-system/industry/chemicals' },
      { title: 'Plastics Europe', note: '유럽 생산자의 에너지와 생산 구조를 함께 볼 때 쓰는 공개 페이지입니다.', url: 'https://plasticseurope.org/' },
    ],
    invest: [
      { title: 'OECD, Global Plastics Outlook', note: '증설 뉴스를 보기 전에, 앞으로 원료 사용과 폐기 규제가 어떻게 변하는지 잡는 보고서입니다.', url: 'https://www.oecd.org/en/publications/global-plastics-outlook_de747aef-en.html' },
      { title: 'Plastics Europe', note: '유럽 용량과 용도별 수요를 발표 용량과 비교할 때 씁니다.', url: 'https://plasticseurope.org/' },
    ],
    rule: [
      { title: 'European Commission, Plastics', note: '유럽의 플라스틱 규칙이 포장과 재활용에 무엇을 요구하는지 보는 공식 페이지입니다.', url: 'https://environment.ec.europa.eu/topics/plastics_en' },
      { title: '바젤협약, 플라스틱 폐기물', note: '폐기 플라스틱의 국가 간 이동이 거래에 어떤 제한이 되는지 확인하는 공식 설명입니다.', url: 'https://www.basel.int/Implementation/Plasticwaste/Overview/tabid/8347/Default.aspx' },
    ],
    price: [
      { title: 'IEA, 화학산업과 에너지', note: '원료와 에너지 비용이 수지 가격으로 이어지는 길을 보는 자료입니다.', url: 'https://www.iea.org/energy-system/industry/chemicals' },
      { title: 'OECD, Global Plastics Outlook', note: '한 번의 가격 급등을 긴 수급과 분리해서 보게 하는 보고서입니다.', url: 'https://www.oecd.org/en/publications/global-plastics-outlook_de747aef-en.html' },
    ],
    market: [
      { title: 'OECD, Global Plastics Outlook', note: '나라별 사용량과 폐기 흐름을 시장 전망과 나란히 보는 보고서입니다.', url: 'https://www.oecd.org/en/publications/global-plastics-outlook_de747aef-en.html' },
      { title: 'Plastics Europe', note: '용도별 수요가 포장, 자동차, 건설 중 어디에 있는지를 볼 때 씁니다.', url: 'https://plasticseurope.org/' },
    ],
  }
  const books: Record<string, LinkItem[]> = {
    make: [
      { title: 'A. Brent Strong, Plastics: Materials and Processing', note: '수지가 만들어지고 가공되는 순서를 공장 언어로 정리한 책입니다. 고객의 “어떻게 만들어지나요”에 답할 때 목차부터 보면 됩니다.', url: book('Strong Plastics Materials and Processing') },
      { title: 'Joel R. Fried, Polymer Science and Technology', note: '단량체에서 중합, 물성으로 가는 길을 설명합니다. 영업 문구보다 수지 차이의 근거를 볼 때 씁니다.', url: book('Fried Polymer Science and Technology') },
    ],
    recycle: [
      { title: 'Trevor M. Letcher 편, Plastic Waste and Recycling', note: '회수, 선별, 재생 원료의 한계를 한 권에서 다룹니다. 재활용 뉴스를 품질과 비용으로 나눠 읽을 때 좋습니다.', url: book('Plastic Waste and Recycling Trevor Letcher') },
      { title: 'Susan Freinkel, Plastic: A Toxic Love Story', note: '산업 해설서는 아니지만, 규제가 왜 소비자 질문에서 시작되는지를 보여 줍니다.', url: book('Plastic A Toxic Love Story Freinkel') },
    ],
    power: [
      { title: 'Robin Kent, Energy Management in Plastics Processing', note: '압출과 성형 공장에서 전기가 원가의 어디를 차지하는지 다루는 책입니다.', url: book('Energy Management in Plastics Processing Robin Kent') },
      { title: 'A. Brent Strong, Plastics: Materials and Processing', note: '공정별로 에너지가 들어가는 위치를 수지 가공 순서와 함께 봅니다.', url: book('Strong Plastics Materials and Processing') },
    ],
    invest: [
      { title: 'Duncan Seddon, Petrochemical Economics', note: '증설이 언제 가격이 되는지를 원료와 공정 선택으로 설명하는 책입니다. 투자 발표를 당장의 시세로 오해하지 않게 합니다.', url: book('Petrochemical Economics Duncan Seddon') },
      { title: 'R. J. Crawford, Plastics Engineering', note: '늘어날 용량이 어떤 가공 능력인지, 범용과 특수 제품을 구분할 때 씁니다.', url: book('Crawford Plastics Engineering') },
    ],
    rule: [
      { title: 'Trevor M. Letcher 편, Plastic Waste and Recycling', note: '규제 문구 뒤에 있는 회수와 재질 설계의 실무 조건을 봅니다.', url: book('Plastic Waste and Recycling Trevor Letcher') },
      { title: 'John R. Wagner Jr., Multilayer Flexible Packaging', note: '규제가 복합 필름의 층 구조를 어디로 미는지 볼 때 쓰는 책입니다.', url: book('Multilayer Flexible Packaging Wagner') },
    ],
    price: [
      { title: 'Duncan Seddon, Petrochemical Economics', note: '납사, 에탄, 가동률이 수지 가격으로 이어지는 길을 설명합니다. 제목의 퍼센트는 원문에서 확인하고, 구조는 이 책으로 봅니다.', url: book('Petrochemical Economics Duncan Seddon') },
      { title: 'A. Brent Strong, Plastics: Materials and Processing', note: '가격이 어느 공정에서 가공비로 바뀌는지 볼 때 씁니다.', url: book('Strong Plastics Materials and Processing') },
    ],
    market: [
      { title: 'R. J. Crawford, Plastics Engineering', note: '시장 글을 포장, 자동차, 건설의 실제 가공과 연결할 때 씁니다.', url: book('Crawford Plastics Engineering') },
      { title: 'Duncan Seddon, Petrochemical Economics', note: '수요 전망과 원료 경제를 분리해서 보게 합니다.', url: book('Petrochemical Economics Duncan Seddon') },
    ],
  }
  const extra = topic === '필름' || topic === '연포장'
    ? [{ title: 'Toshitaka Kanai, Gregory A. Campbell, Film Processing', note: '필름의 압출, 연신, 두께와 속도가 어떻게 맞물리는지 다루는 책입니다. 필름·연포장 뉴스의 다음 읽기로 맞습니다.', url: book('Film Processing Kanai Campbell') }]
    : []
  return { docs: docs[kind] || docs.market, books: [...extra, ...(books[kind] || books.market)].slice(0, 3) }
}

function memo(row: Row) {
  const title = row.title_ko || row.title
  const country = row.country || '해당 국가'
  const topic = row.topic || '시장'
  const source = row.source_name || '원문 매체'
  const kind = kindOf(title)
  const near = (neighbors[country] || ['한국', '중국', '미국', '독일']).join(', ')
  const text: Record<string, [string, string, string, string]> = {
    make: [
      `「${title}」는 시세 속보가 아니라 제조 순서를 묻는 글입니다. ${source}가 ${country}의 ${topic}에서 이 질문을 꺼낸 것은, 수지 이름만으로는 출발점을 설명하기 어려워졌기 때문입니다. 가스나 납사에서 단량체를 만들고, 중합으로 펠릿이 된 뒤에야 필름과 부품이 됩니다.`,
      `이런 글은 사고가 나서 나오지 않습니다. 만드는 과정이 표시와 규제의 범위가 되었기 때문입니다. 포장이 PE인지, PP인지, 복합 필름인지, 분리가 되는지를 고객이 한 질문으로 묶기 시작했습니다.`,
      `한국 회사는 수지 등급, 층 구조, 첨가제, 재활용 표시를 한 장으로 답할 수 있어야 합니다. 복합 필름이면 어떤 층이 떨어지지 않는지를 숨기지 않는 편이 이후의 감점보다 낫습니다.`,
      `설명 글이 그날의 펠릿 가격을 바꾸지는 않습니다. 다만 성분 공개와 단일 재질 요구가 따라오면, 복합 구조의 가공비는 줄고 재질을 단순화하는 비용이 생깁니다.`,
    ],
    recycle: [
      `「${title}」는 버려진 플라스틱을 다시 원료로 볼 수 있는지를 다루는 글입니다. ${country}의 ${topic}에서 핵심은 분리배출 구호가 아니라 재생 펠릿의 품질, 식품 포장 가능 여부, 새 수지와의 가격 차이입니다.`,
      `막히는 곳은 수집량이 아니라 선별, 세척, 냄새, 색, 물성 편차인 경우가 많습니다. 그 문을 통과하지 못하면 브랜드는 새 수지를 다시 섞고, 재활용률은 비용이 됩니다.`,
      `한국은 전량 교체보다, 식품 포장과 산업용 필름을 나눠 몇 퍼센트까지 넣을 수 있는지 시험 범위를 정하는 쪽이 맞습니다. 고객이 요구하는 증빙은 사진보다 물성과 공급사 이름입니다.`,
      `돈은 수집, 선별, 그리고 새 수지와의 차이에서 움직입니다. 재생 원료가 더 비싸면 의무 비율까지만 사고, 의무가 없으면 싼 쪽으로 발주가 돌아갑니다.`,
    ],
    power: [
      `「${title}」는 수지 시세보다 공장의 전력을 먼저 보여주는 글입니다. ${country}에서 전기요금이 움직이면 중합, 압출, 코팅의 가동시간이 같이 움직입니다. ${source}의 제목은 생산량보다 킬로와트당 원가가 견디는지를 묻습니다.`,
      ` polymerization과 연신은 전기를 많이 씁니다. 요금이 오르면 노후 라인부터 멈추고, 그 공백을 수입 필름이나 수입 펠릿이 채웁니다. 피크 시간 제한만 있어도 후육과 장폭의 납기가 먼저 흔들립니다.`,
      `국내 공장도 전력 단가를 가공비와 분리해 두어야 합니다. ${country}발 납기가 밀리면 한국 대체 생산 문의가 뒤따릅니다. 수주 전에 전력 할증을 견적에 넣을 수 있는지를 정해 두는 것이 대응입니다.`,
      `전기요금은 가공비 안에 숨어 있다가, 오르면 견적서의 별도 항목이 됩니다. 고객이 그 항목을 거절하면 마진이 먼저 줄고 다음으로 가동일이 줄어듭니다.`,
    ],
    invest: [
      `「${title}」는 오늘 출하가 아니라 앞으로 생길 설비를 말하는 글입니다. ${country}의 ${topic} 투자는 착공과 상업 가동 사이에 시간이 있습니다. ${source}의 발표를 현재의 가격 하락으로 바로 번역하면 안 됩니다.`,
      `용량이 커도 인허가, 전력, 부두, 하류 고객이 없으면 가동은 늦어집니다. 볼 일은 숫자보다 어떤 그레이드를 어느 지역에 팔려는 발표인지입니다.`,
      `한국이 수출하는 필름, 포장, 부품과 같은 그레이드면 1년 뒤 가격 협상에서 그 증설이 인하 근거가 됩니다. 다른 그레이드면 범용은 풀리고 특수 제품의 여유는 남을 수 있습니다.`,
      `이 돈은 오늘의 원료 대금이 아닙니다. 설비와 부지에 묶였다가, 펠릿과 필름으로 나오는 시점에야 시장 가격에 닿습니다.`,
    ],
    rule: [
      `「${title}」는 가격보다 규칙의 변화입니다. ${country}의 ${topic}에서 금지 목록, 재생 원료 비율, 표시 의무는 설계 자체를 바꿉니다. ${source}가 전한 규칙에서 누가 비용을 내는지를 먼저 봐야 합니다.`,
      `규제는 여론만으로 생기지 않습니다. 자국 산업, 수입품, 재활용 설비의 형편이 함께 작용합니다. 금지에 가까우면 대체 재질 비용이 오르고, 함량 규칙이면 재생 원료 계약이 생깁니다.`,
      `한국 수출은 상대국 규칙을 라벨과 층 구조에 반영해야 합니다. 영업이 늦게 알면 인쇄판과 원단 재고가 먼저 손실이 됩니다. 금지 물질, 표시 문구, 재생 함량 중 무엇이 바뀌는지 한 줄로 적어 두는 것이 대응입니다.`,
      `나가는 돈은 벌금보다 설계 변경, 재고 폐기, 인증 시험입니다. 새 규격의 원단을 먼저 가진 회사는 그 비용을 단가에 넣을 수 있습니다.`,
    ],
    price: [
      `「${title}」는 ${country}의 ${topic} 비용이 외부 충격으로 흔들린다는 글입니다. 정세, 제재, 운임, 정기보수는 펠릿 가격에 먼저 들어오고 필름과 포장 견적에는 늦게 들어옵니다. ${source}의 제목은 일시적인 소동이 아니라 계약 단가를 언제 고칠지의 문제입니다.`,
      `가격이 튀는 이유는 수요가 늘어서가 아니라 만들 수 있는 물량이 줄어서인 경우가 많습니다. 제목에 비율이 있어도 그 숫자는 여기서 다시 보증하지 않습니다. 계약에 넣기 전에 원문의 기간과 수지 종류를 확인해야 합니다.`,
      `한국 가공사는 재고 주수와 판매가 수정 시점을 같이 봐야 합니다. 원료가 먼저 오르고 납품가는 다음 분기라면 그 사이 마진이 얇아집니다. 급하다고 그레이드를 바꾸면 씰, 투명, 고객 승인이 깨집니다. 같은 방향의 소식이 한 번 더 나오기 전에는 스팟 구매만 조절하는 편이 안전합니다.`,
      `돈이 막히는 자리는 가공사입니다. 원료 대금은 먼저 나가고 납품 대금은 나중에 들어옵니다. 조정 조항이 없는 몇 주가 가장 얇고, 그 차액은 공장 마진에서 빠집니다.`,
    ],
    market: [
      `「${title}」는 ${country} ${topic}의 수급이 어디로 기우는지 보여주는 글입니다. ${source}의 낙관이나 경고보다, 가동률과 재고, 수출 오더가 같은 방향인지를 보는 것이 먼저입니다.`,
      `원인은 한 가지가 아닙니다. 원료 스프레드, 브랜드 발주, 유통 재고는 속도가 다릅니다. 성장이라는 제목에도 물량은 늘고 가격은 빠질 수 있고, 둔화라는 제목에도 특수 필름은 빠듯할 수 있습니다.`,
      `한국은 ${country}를 경쟁자이자 고객으로 동시에 봐야 합니다. 수요가 줄면 수출 단가가 약해지고, 공급이 줄면 국내 대체 주문이 늘어납니다. 어느 쪽인지 정하기 전에는 생산계획을 바꾸지 않는 것이 맞습니다.`,
      `시장 글의 돈은 재고입니다. 전망만 좋고 발주가 늦으면 원료 재고가 자금을 묶습니다. 제목의 분위기와 통장의 출금 시점은 분리해야 합니다.`,
    ],
  }
  const picked = text[kind] || text.market
  return [
    { h: '배경', body: picked[0] },
    { h: '원인', body: picked[1] },
    { h: '한국의 대응 방향', body: picked[2] },
    { h: '돈의 흐름', body: picked[3] },
    { h: '주변국의 신호', body: `${country}와 나란히 볼 나라는 ${near}입니다. 같은 문장을 반복하지 않고, 아래에는 그 나라의 ${topic}과 맞대어 볼 제목과 자료만 골랐습니다. 제목이 가격이면 원가, 규제면 설계, 투자면 가동 시점을 비교하면 됩니다.` },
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
      const { data: more } = await supabase.from('news_digests').select('id, title, title_ko, country, topic, published_on, source_name, source_url').neq('id', id).order('published_on', { ascending: false }).limit(80)
      setAround((more || []) as Row[])
    })
  }, [id])

  if (allowed === null) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8"><p>관리자 또는 전문가만 볼 수 있습니다.</p></div>
  if (!row) return <p className="text-center py-10">이 글을 볼 수 없습니다.</p>

  const near = neighbors[row.country || ''] || []
  const pool = [...around.filter((item) => item.country === row.country), row].filter((item) => item.topic === row.topic).sort((a, b) => (b.published_on || '').localeCompare(a.published_on || ''))
  const index = pool.findIndex((item) => item.id === row.id)
  const newer = index > 0 ? pool[index - 1] : null
  const older = index >= 0 && index < pool.length - 1 ? pool[index + 1] : null
  const others = around.filter((item) => item.country === row.country && item.topic !== row.topic && around.findIndex((candidate) => candidate.topic === item.topic && candidate.country === item.country) === around.indexOf(item)).slice(0, 6)
  const related = around.filter((item) => item.topic === row.topic || near.includes(item.country || '')).slice(0, 5)
  const sections = memo(row)
  const more = references(kindOf(row.title_ko || row.title), row.topic || '')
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
        <h1 className="text-2xl font-bold">{row.title_ko || row.title}</h1>
        <p className="text-sm mt-2">출처: {row.source_name || '원문 매체'} ({row.published_on}) · {row.country || '나라 미정'} · {row.topic || '분야 미정'}</p>
        <p className="mt-4 text-sm text-[var(--foreground)]/70">아래는 기사 전문의 번역이 아닙니다. 이 제목이 한국 플라스틱 거래에서 어떤 의미인지를 정리한 검토입니다. 수치와 인용은 원문에서 확인하세요.</p>
        {sections.map((section) => <section key={section.h} className="mt-6"><h2 className="text-lg font-semibold">{section.h}</h2><p className="mt-2 leading-8">{section.body}</p></section>)}

        <section className="mt-8">
          <h2 className="text-lg font-semibold">더 깊게 이해하기</h2>
          <p className="mt-2 text-sm text-[var(--foreground)]/70">같은 분야와 주변국에서 이미 저장한 제목입니다. 본문은 옮기지 않았습니다.</p>
          <div className="mt-3 space-y-3">
            {related.map((item) => (
              <div key={item.id} className="border-b border-[var(--border)] pb-3">
                <a href={'/news/' + item.id} className="font-medium">{item.title_ko || item.title}</a>
                <p className="text-sm mt-1">{item.country} · {item.topic} · {item.source_name || '출처 없음'}. {item.topic === row.topic ? '같은 분야의 다른 기록이라 오늘의 방향과 같은지 보면 됩니다.' : '주변 분야의 기록이라 가격, 규제, 가동 중 무엇이 먼저였는지 대조하면 됩니다.'}</p>
                {item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className="text-sm text-[var(--accent)]">원문</a>}
              </div>
            ))}
            {related.length === 0 && <p className="text-sm">아직 맞춰 볼 저장된 제목이 없습니다.</p>}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">관련 자료</h2>
          <div className="mt-3 space-y-3">
            {more.docs.map((item) => <div key={item.url}><a href={item.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--accent)]">{item.title}</a><p className="text-sm mt-1">{item.note}</p></div>)}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">함께 볼 책</h2>
          <div className="mt-3 space-y-3">
            {more.books.map((item) => <div key={item.title}><a href={item.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--accent)]">{item.title}</a><p className="text-sm mt-1">{item.note}</p></div>)}
          </div>
        </section>

        {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-block mt-6 text-sm text-[var(--accent)]">원문 기사 보기</a>}
        <p className="mt-6 text-xs text-[var(--foreground)]/60">수정·삭제를 원하시면 asiafield@msn.com 으로 연락해 주세요. 책 본문과 기사 전문은 올리지 않습니다.</p>
      </article>
    </div>
  )
}
