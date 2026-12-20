'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams } from 'next/navigation'

type Row = { id: string; title: string; title_ko?: string | null; published_on?: string; source_name?: string | null; source_url?: string | null; country?: string | null; topic?: string | null }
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

function detail(heading: string, kind: string, title: string, country: string, topic: string, source: string) {
  const near = (neighbors[country] || ['한국', '중국', '미국', '독일']).join(', ')
  const lens: Record<string, string> = {
    make: `${source}의 「${title}」는 가격 속보가 아니라 제조 순서를 묻는 글입니다. 납사나 에탄에서 단량체를 만들고, 중합으로 펠릿이 된 다음 압출과 성형으로 필름과 부품이 됩니다. ${country}의 ${topic}에서 이 질문이 나왔다는 것은 고객이 상품명 대신 출발 원료와 층 구조를 묻기 시작했다는 뜻입니다.`,
    recycle: `「${title}」는 회수량을 자랑하는 글이 아닙니다. ${country} ${topic}에서 재생 원료가 식품 포장에 들어갈 수 있는지, 냄새와 색과 물성이 버티는지, 새 수지보다 비싼지가 실제 내용입니다. ${source}의 제목은 그 세 문 중 어디가 닫혔는지를 읽어야 합니다.`,
    power: `「${title}」는 펠릿 시세보다 공장의 전기를 먼저 보여 줍니다. ${country}에서 요금이나 피크 제한이 바뀌면 중합, 연신, 코팅의 가동시간이 같이 바뀝니다. ${source}가 ${topic} 자리에 올린 글이라도 압박의 시작은 킬로와트당 원가입니다.`,
    invest: `「${title}」는 오늘 출하된 물량이 아니라 앞으로 생길 설비입니다. ${country}의 ${topic} 투자는 착공, 전력 계약, 부두, 하류 고객이 갖춰진 뒤에야 상업 가동이 됩니다. ${source}의 용량 숫자를 이번 달 가격 하락으로 바꾸면 순서가 틀립니다.`,
    rule: `「${title}」는 가격표보다 규칙의 변경입니다. ${country}의 ${topic}에서 금지 물질, 재생 함량, 표시 문구는 인쇄판과 층 구조를 바꿉니다. ${source}의 문장에서 비용을 내는 쪽이 원료사인지, 포장사인지, 브랜드인지가 한국 수출의 대응을 가릅니다.`,
    price: `「${title}」는 ${country} ${topic}의 비용이 바깥 충격으로 움직인다는 글입니다. 정세, 제재, 운임, 정기보수는 펠릿에 먼저 들어오고 필름과 포장 견적에는 늦게 들어옵니다. ${source}가 적은 비율은 여기서 다시 보증하지 않으며, 기간과 수지 종류는 원문에서 확인해야 합니다.`,
    market: `「${title}」는 ${country} ${topic}의 수급이 어느 쪽으로 기우는지 보여 줍니다. ${source}의 낙관이나 경고보다 가동률, 재고, 수출 오더가 같은 방향인지가 먼저입니다. 성장이라는 말에도 가격은 빠질 수 있고, 둔화라는 말에도 특수 필름은 빠듯할 수 있습니다.`,
  }
  const common = [
    { h: '이 제목에서 읽을 것', body: `${lens[kind] || lens.market} 이 칸은 「${heading}」만 길게 펼친 검토입니다. 기사 문장을 5,000자로 옮겨 적지 않았고, 한국에서 수지를 사고 필름과 포장을 만드는 사람이 같은 제목을 어떻게 나눠 읽으면 되는지를 항목으로 정리했습니다.` },
    { h: '공급망에서 흔들리는 자리', body: `플라스틱의 돈과 납기는 한 공장에서 끝나지 않습니다. 원료 설비, 운임, 중합, 압출, 인쇄와 라미, 브랜드의 발주, 유통 재고가 서로 다른 속도로 움직입니다. ${country}는 이 사슬에서 공급자일 수도 있고 큰 수요자일 수도 있습니다. ${topic} 뉴스는 그 나라 전체가 아니라 사슬의 한 칸입니다. 원료 칸이면 펠릿과 계약 단가, 필름과 연포장이면 두께와 씰과 승인, 전력이면 가동시간, 투자면 1년에서 3년 뒤의 용량, 규제면 설계 변경입니다. ${near}는 같은 칸이 옆 나라로 번지는지를 보는 비교 대상입니다. 한 나라만 시끄럽고 옆 나라가 잠잠하면 설비 고장이나 현지 규제일 가능성이 크고, 여러 나라가 같은 방향이면 원료나 운임의 공통 충격일 가능성이 큽니다.` },
    { h: '이번 주에 확인할 여덟 가지', body: `첫째, 수지가 PE, PP, PET, PVC, 나일론 중 무엇인지, 필름용인지 사출용인지. 둘째, 가격이나 규칙이 스팟인지 월 계약인지 분기 계약인지. 셋째, 기준이 공장도인지 한국 도착인지, 운임과 관세가 들어 있는지. 넷째, 멈춘 설비나 새 공장이 있다면 재시작이나 가동이 주 단위인지 해 단위인지. 다섯째, 우리 재고가 2주인지 6주인지, 고객 오더가 그 재고를 넘는지. 여섯째, 납품 계약에 원료 연동이나 규제 변경 조항이 있는지, 반영 시점이 다음 달인지 다음 분기인지. 일곱째, 대체 그레이드와 대체 층 구조는 고객 승인이 끝났는지. 여덟째, 같은 방향의 제목이 ${near}에도 있는지. 하나라도 비어 있으면 생산계획 전체를 바꾸지 말고, 스팟 구매와 이번 주 출하만 나누는 것이 맞습니다.` },
    { h: '한국 공장에서 할 일의 순서', body: `순서는 뉴스 전달, 재고 확인, 고객 조항 확인, 그다음 견적입니다. 영업이 먼저 단가를 고치면 구매와 생산이 따라가지 못합니다. ${topic}이 필름이나 연포장이면 씰 온도와 투명, 인쇄 핀트가 그레이드를 바꿀 때 먼저 깨집니다. 전자소재, 광학, 메디칼, 자동차는 승인 기간이 길어 가격만으로 공급선을 바꾸면 납기를 잃습니다. 건축과 산업용은 대체가 빠른 대신 낮은 가격의 수입품이 바로 들어옵니다. 전력 이슈면 할증을 견적 항목으로 분리하고, 투자 뉴스면 같은 그레이드가 한국 수출과 겹치는지만 표시해 둡니다. 규제면 금지 물질, 표시 문구, 재생 함량을 한 줄로 적어 인쇄와 구매에 같은 문구를 줍니다.` },
    { h: '돈과 계약', body: `가공사의 자금은 원료 대금이 먼저 나가고 납품 대금이 나중에 들어옵니다. 가격 급등 뉴스가 계약에 반영되기 전의 몇 주가 가장 얇습니다. 조정 조항이 없으면 그 차액은 공장 마진에서 빠집니다. 재활용 의무는 재생 원료가 더 비쌀 때 의무 비율까지만 사게 만들고, 규제는 벌금보다 재고 폐기와 금형, 인쇄판, 인증에서 돈이 나갑니다. 투자 발표의 돈은 오늘의 구매 대금이 아니라 설비에 묶인 돈이라, 펠릿으로 나오는 시점과 오늘의 시세를 겹쳐 보면 안 됩니다. 전기요금은 가공비 안에 숨어 있다가 오르면 별도 항목이 됩니다. 고객이 그 항목을 거절하면 가동일을 줄일지를 생산과 미리 정해야 합니다.` },
    { h: '다음 기록과 같이 보기', body: `이 글 하나는 방향의 시작입니다. 내일 같은 칸에 같은 방향의 제목이 남으면, 오늘은 일시적인 문장이 아니라 계약과 재고를 볼 이유가 됩니다. 반대 제목이 오면 첫 글을 철회하는 것이 아니라 기간과 수지가 달랐는지를 봅니다. ${near}의 제목은 아래 목록에서 제목만 대조하면 됩니다. 본문을 여기로 옮기지 않는 이유는, 숫자와 회사의 문장은 원문 링크에서 확인해야 하기 때문입니다. 책이 필요한 경우는 제목의 느낌을 공정과 원가의 순서로 다시 배울 때입니다.` },
  ]
  if (heading === '배경') common[1].body += ` 배경에서 더 볼 것은 ${country}가 원료를 내보내는지, 설비를 파는지, 가공을 들여오는지입니다. 도움을 주는 나라의 글은 공급과 기술의 값이고, 도움을 받는 나라의 글은 공장 착공과 수입 원료의 값인 경우가 많습니다. 같은 제목도 그 위치에 따라 한국에는 경쟁이 되기도 하고 주문이 되기도 합니다.`
  if (heading === '원인') common[2].body += ` 원인에서는 수요 증가와 공급 차질을 섞지 않는 것이 핵심입니다. 수요가 늘면 주문과 재고가 같이 줄고, 설비가 멈추면 주문은 남는데 펠릿만 비싸집니다. 규제와 전력, 투자는 오늘의 주문과 별개의 원인입니다. 제목에 두 가지가 함께 있으면 어느 쪽이 먼저인지를 원문의 문단 순서로 확인하세요.`
  if (heading === '한국의 대응 방향') common[3].body += ` 대응의 끝은 회의록 한 줄입니다. 구매는 이번 주 살 물량, 영업은 고칠 수 있는 단가와 고칠 수 없는 단가, 생산은 승인 없이 바꾸면 안 되는 그레이드를 나눠 적습니다. 세 줄이 다르면 아직 대응이 아닙니다.`
  if (heading === '돈의 흐름') common[4].body += ` 돈의 흐름을 더 나누면 스팟 현금, 월 정산, 분기 단가, 인증과 금형처럼 한 번만 나가는 돈이 있습니다. 뉴스에 반응해 네 가지를 한 번에 움직이면 좋은 가격을 놓치거나 승인을 깨뜨립니다.`
  if (heading === '주변국의 신호') common[5].body += ` ${near} 가운데 오늘의 ${topic}과 같은 단어를 쓰는 제목만 먼저 보십시오. 단어가 달라도 전력, 규제, 증설은 ${topic}의 원가나 납기를 바꿉니다. 같은 문장을 세 번 반복해서 신호라고 하지 않고, 제목 목록으로 대조합니다.`
  return common
}

function memo(row: Row) {
  const title = row.title_ko || row.title
  const country = row.country || '해당 국가'
  const topic = row.topic || '시장'
  const kind = kindOf(title)
  const short: Record<string, string[]> = {
    make: [`「${title}」는 제조 순서를 묻는 글입니다. 고객이 출발 원료와 층 구조를 보기 시작했습니다.`, `원인은 사고가 아니라, 만드는 과정이 표시와 규제의 범위가 된 것입니다.`, `한국은 수지 등급, 층 구조, 첨가제, 재활용 표시를 한 장으로 답할 수 있어야 합니다.`, `설명 글이 당일 시세를 바꾸지는 않지만, 단일 재질 요구는 가공비를 바꿉니다.`, `${country}와 나란히 볼 나라의 제목은 아래에서 대조합니다.`],
    recycle: [`「${title}」는 재생 원료의 품질과 가격, 식품 포장 가능 여부를 묻는 글입니다.`, `막히는 곳은 수집량보다 선별, 냄새, 물성인 경우가 많습니다.`, `한국은 식품용과 산업용을 나눠 넣을 수 있는 비율부터 시험하면 됩니다.`, `재생 원료가 더 비싸면 의무 비율까지만 사고 나머지는 미룹니다.`, `${country}의 ${topic}과 옆 나라 제목이 같은 방향인지를 아래에서 봅니다.`],
    power: [`「${title}」는 공장 전력과 가동시간을 보여주는 글입니다.`, `중합과 연신은 전기를 많이 써서, 요금과 피크 제한이 납기를 바꿉니다.`, `한국은 전력 할증을 견적 항목으로 뺄 수 있는지 정하면 됩니다.`, `고객이 할증을 거절하면 마진 다음으로 가동일이 줄어듭니다.`, `옆 나라의 전력과 가동 제목은 아래에서 대조합니다.`],
    invest: [`「${title}」는 오늘 출하가 아니라 앞으로의 설비입니다.`, `용량보다 어떤 그레이드를 어디에 팔려는지가 원인입니다.`, `한국 수출과 같은 그레이드면 이후 단가 협상의 근거가 됩니다.`, `투자금은 설비에 묶여 있다가 가동 뒤에야 시장 가격에 닿습니다.`, `옆 나라 증설과 수요 제목은 아래에서 대조합니다.`],
    rule: [`「${title}」는 ${country} ${topic}의 규칙 변경입니다.`, `금지인지, 함량인지, 표시인지에 따라 견적이 달라집니다.`, `한국 수출은 라벨과 층 구조에 반영하기 전에 한 줄로 적어야 합니다.`, `돈은 벌금보다 재고 폐기와 인쇄판, 인증에서 나갑니다.`, `같은 규칙이 옆 나라로 번지는지는 아래 제목으로 봅니다.`],
    price: [`「${title}」는 ${country} ${topic} 비용이 바깥 충격으로 움직인다는 글입니다.`, `물량이 줄어서 오르는 경우와 수요가 늘어서 오르는 경우를 나눕니다.`, `한국은 재고 주수와 납품가 수정 시점이 어긋나는 구간만 먼저 막으면 됩니다.`, `원료 대금은 먼저 나가고 납품 대금은 나중에 들어옵니다.`, `옆 나라에도 같은 비용 제목이 있는지는 아래에서 봅니다.`],
    market: [`「${title}」는 ${country} ${topic} 수급의 방향입니다.`, `원료, 발주, 유통 재고의 속도가 달라 제목 하나로 결론내지 않습니다.`, `한국에는 경쟁이 될 수도 있고 대체 주문이 될 수도 있습니다.`, `시장 글의 돈은 재고 자금입니다.`, `옆 나라 제목과 같은 방향인지는 아래에서 대조합니다.`],
  }
  const picked = short[kind] || short.market
  return ['배경', '원인', '한국의 대응 방향', '돈의 흐름', '주변국의 신호'].map((h, index) => ({ h, body: picked[index] }))
}

function references(kind: string, topic: string) {
  const docs: Record<string, LinkItem[]> = {
    make: [{ title: 'Plastics Europe, 플라스틱이 만들어지는 과정', note: '원료에서 제품까지의 공개 설명입니다.', url: 'https://plasticseurope.org/plastics-explained/' }, { title: 'IEA, 화학산업과 에너지', note: '중합과 원료가 에너지를 얼마나 쓰는지 봅니다.', url: 'https://www.iea.org/energy-system/industry/chemicals' }],
    recycle: [{ title: 'Ellen MacArthur Foundation, New Plastics Economy', note: '재활용을 설계와 회수의 조건으로 봅니다.', url: 'https://www.ellenmacarthurfoundation.org/the-new-plastics-economy-rethinking-the-future-of-plastics' }, { title: 'OECD, Global Plastics Outlook', note: '나라별 사용량과 폐기 흐름입니다.', url: 'https://www.oecd.org/en/publications/global-plastics-outlook_de747aef-en.html' }],
    power: [{ title: 'IEA, 화학산업과 에너지', note: '전력 비용과 화학 생산의 연결입니다.', url: 'https://www.iea.org/energy-system/industry/chemicals' }, { title: 'Plastics Europe', note: '유럽 생산 구조와 함께 봅니다.', url: 'https://plasticseurope.org/' }],
    invest: [{ title: 'OECD, Global Plastics Outlook', note: '증설 전에 볼 긴 수급 보고서입니다.', url: 'https://www.oecd.org/en/publications/global-plastics-outlook_de747aef-en.html' }, { title: 'Plastics Europe', note: '용도별 수요와 용량을 비교합니다.', url: 'https://plasticseurope.org/' }],
    rule: [{ title: 'European Commission, Plastics', note: '유럽 플라스틱 규칙의 공식 페이지입니다.', url: 'https://environment.ec.europa.eu/topics/plastics_en' }, { title: '바젤협약, 플라스틱 폐기물', note: '폐기물의 국가 간 이동 제한입니다.', url: 'https://www.basel.int/Implementation/Plasticwaste/Overview/tabid/8347/Default.aspx' }],
    price: [{ title: 'IEA, 화학산업과 에너지', note: '원료와 에너지가 가격으로 이어지는 길입니다.', url: 'https://www.iea.org/energy-system/industry/chemicals' }, { title: 'OECD, Global Plastics Outlook', note: '한 번의 급등과 긴 수급을 분리합니다.', url: 'https://www.oecd.org/en/publications/global-plastics-outlook_de747aef-en.html' }],
    market: [{ title: 'OECD, Global Plastics Outlook', note: '나라별 사용량과 폐기입니다.', url: 'https://www.oecd.org/en/publications/global-plastics-outlook_de747aef-en.html' }, { title: 'Plastics Europe', note: '포장, 자동차, 건설 수요입니다.', url: 'https://plasticseurope.org/' }],
  }
  const books: Record<string, LinkItem[]> = {
    make: [{ title: 'A. Brent Strong, Plastics: Materials and Processing', note: '수지가 가공되는 순서입니다.', url: book('Strong Plastics Materials and Processing') }, { title: 'Joel R. Fried, Polymer Science and Technology', note: '중합과 물성의 근거입니다.', url: book('Fried Polymer Science and Technology') }],
    recycle: [{ title: 'Trevor M. Letcher 편, Plastic Waste and Recycling', note: '회수와 재생 원료의 한계입니다.', url: book('Plastic Waste and Recycling Trevor Letcher') }],
    power: [{ title: 'Robin Kent, Energy Management in Plastics Processing', note: '가공 공장의 전기와 원가입니다.', url: book('Energy Management in Plastics Processing Robin Kent') }],
    invest: [{ title: 'Duncan Seddon, Petrochemical Economics', note: '증설이 언제 가격이 되는지입니다.', url: book('Petrochemical Economics Duncan Seddon') }],
    rule: [{ title: 'John R. Wagner Jr., Multilayer Flexible Packaging', note: '규제가 층 구조를 바꾸는 자리입니다.', url: book('Multilayer Flexible Packaging Wagner') }],
    price: [{ title: 'Duncan Seddon, Petrochemical Economics', note: '납사와 가동률이 수지 가격이 되는 과정입니다.', url: book('Petrochemical Economics Duncan Seddon') }],
    market: [{ title: 'R. J. Crawford, Plastics Engineering', note: '시장 글을 실제 가공과 연결합니다.', url: book('Crawford Plastics Engineering') }],
  }
  const extra = topic === '필름' || topic === '연포장' ? [{ title: 'Kanai, Campbell, Film Processing', note: '필름의 압출과 연신입니다.', url: book('Film Processing Kanai Campbell') }] : []
  return { docs: docs[kind] || docs.market, books: [...extra, ...(books[kind] || books.market)].slice(0, 3) }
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
  const near = neighbors[row.country || ''] || []
  const pool = [...around.filter((item) => item.country === row.country), row].filter((item) => item.topic === row.topic).sort((a, b) => (b.published_on || '').localeCompare(a.published_on || ''))
  const index = pool.findIndex((item) => item.id === row.id)
  const newer = index > 0 ? pool[index - 1] : null
  const older = index >= 0 && index < pool.length - 1 ? pool[index + 1] : null
  const others = around.filter((item) => item.country === row.country && item.topic !== row.topic && around.findIndex((candidate) => candidate.topic === item.topic && candidate.country === item.country) === around.indexOf(item)).slice(0, 6)
  const related = around.filter((item) => item.topic === row.topic || near.includes(item.country || '')).slice(0, 5)
  const sections = memo(row)
  const more = references(kind, row.topic || '')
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
        <p className="mt-4 text-sm text-[var(--foreground)]/70">항목 이름을 누르면 그 부분만 길게 열립니다. 기사 전문을 5,000자로 복사한 글이 아니라, 제목의 성격에 맞춰 확인 순서와 계약, 공장 대응을 정리한 검토입니다.</p>
        {sections.map((section) => (
          <section key={section.h} className="mt-6">
            <button type="button" className="text-lg font-semibold" onClick={() => setOpen(open === section.h ? null : section.h)}>
              {section.h} <span className="text-sm font-normal text-[var(--accent)]">{open === section.h ? '접기' : '자세히'}</span>
            </button>
            <p className="mt-2 leading-8">{section.body}</p>
            {open === section.h && (
              <div className="mt-3 space-y-4 rounded-xl bg-white/70 p-4">
                {detail(section.h, kind, title, row.country || '해당 국가', row.topic || '시장', row.source_name || '원문 매체').map((block) => (
                  <div key={block.h}>
                    <h3 className="font-semibold">{block.h}</h3>
                    <p className="mt-1 leading-8">{block.body}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
        <section className="mt-8">
          <h2 className="text-lg font-semibold">더 깊게 이해하기</h2>
          <div className="mt-3 space-y-3">
            {related.map((item) => (
              <div key={item.id} className="border-b border-[var(--border)] pb-3">
                <a href={'/news/' + item.id} className="font-medium">{item.title_ko || item.title}</a>
                <p className="text-sm mt-1">{item.country} · {item.topic} · {item.source_name || '출처 없음'}. {item.topic === row.topic ? '같은 분야라 방향이 같은지 보면 됩니다.' : '옆 분야라 무엇이 먼저 움직였는지 대조하면 됩니다.'}</p>
                {item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className="text-sm text-[var(--accent)]">원문</a>}
              </div>
            ))}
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
