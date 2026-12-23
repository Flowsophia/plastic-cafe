// Existing notes are never overwritten or inferred from headlines.
export const PAGE_SIZE = 10
export type EditorialSections = { summary: string; analysis: string; background: string; causes: string; outlook: string; related: string; books: string }
const headings: Record<string, keyof EditorialSections> = {
  '핵심 요약':'summary','요약':'summary','기사 해설':'analysis','상세 해설':'analysis','배경':'background','원인':'causes',
  '향후 가능성':'outlook','이후 예상되는 가능성':'outlook','관련 분야':'related','참고·추천 도서':'books','참고 추천 도서':'books','추천 도서':'books',
  'summary':'summary','analysis':'analysis','background':'background','causes':'causes','outlook':'outlook','related fields':'related','books':'books'
}
export function editorialFromNote(value?: string | null) {
  const note = (value || '').trim()
  const context = note.startsWith('세계 동향')
  const collected = !note || context || note.includes('관리자 검토용 제목과 링크') || note.includes('기사 본문은 저장하지 않았습니다')
  const result: EditorialSections = {summary:'',analysis:'',background:'',causes:'',outlook:'',related:'',books:''}
  if (collected) return {sections:result, collected, context, structured:false}
  let field: keyof EditorialSections | undefined
  let structured = false
  const preamble: string[] = []
  for (const line of note.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:#{1,6}\s*)?(?:[1-7][.)]\s*)?([^:：]+)[:：]\s*(.*)$/)
    const raw = match?.[1]?.trim().toLowerCase()
    const key = raw ? headings[raw] ?? headings[raw.replace(/\s+/g,'')] : undefined
    if (key && match) { field=key; structured=true; result[key]+=(result[key]?'\n':'')+match[2]; continue }
    if (field) result[field]+=(result[field]?'\n':'')+line
    else preamble.push(line)
  }
  if (!structured) { result.analysis=note; result.summary=note }
  else if(preamble.join('\n').trim() && !result.analysis) result.analysis=preamble.join('\n').trim()
  return {sections:result,collected,context,structured}
}
export function previewNote(value: string | null | undefined, ko: boolean) {
  const parsed=editorialFromNote(value)
  if (parsed.collected) return {text:ko?'요약 준비 중 · 원문 확인 필요':'Summary pending · read original',pending:true}
  const text=(parsed.sections.summary || parsed.sections.analysis).trim()
  if (!text) return {text:ko?'요약 준비 중':'Summary pending',pending:true}
  return {text,pending:false}
}
export function safeSource(value?:string|null) {
  if (!value) return null
  try {const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null} catch {return null}
}
