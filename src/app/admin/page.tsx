'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Profile = { id: string; nickname?: string | null; full_name?: string | null; phone?: string | null; company_name?: string | null; job_title?: string | null; department?: string | null; intro?: string | null; member_level?: string | null; approved?: boolean | null; is_admin?: boolean | null; created_at?: string | null; login_email?: string | null; contact_email?: string | null; email_confirmed_at?: string | null }
type Post = { id: string; title: string; created_at: string; view_count: number | null; like_count: number | null; user_id: string }
type Visit = { id: string; visited_at: string; ip: string | null; country_header: string | null; city: string | null; path: string | null; timezone: string | null; referrer: string | null }
type Task = { id: string; body: string; done: boolean; created_at: string }

const levels = [
  { id: 'student', name: '학생' },
  { id: 'industry', name: '업종 종사자' },
  { id: 'semi', name: '준전문가' },
  { id: 'expert', name: '전문가' },
]
const levelName = (id?: string | null) => levels.find((item) => item.id === id)?.name || '미정'
const reasons = [
  { id: 'quiet', title: '오랜 기간 방문이 없음', text: '오랫동안 카페에 들어오지 않으셔서, 회원 자리를 정중히 정리하게 되었습니다.' },
  { id: 'inactive', title: '활동이 이어지지 않음', text: '가입 이후 글과 대화가 이어지지 않아, 이번에는 회원 자격을 거두게 되었습니다. 부족하다는 뜻이 아니라, 활동 중인 회원 위주로 자리를 두기로 한 것입니다.' },
  { id: 'unverified', title: '등급 자료가 확인되지 않음', text: '등급을 확인하는 데 필요한 자료가 확인되지 않아, 이번 가입을 더 진행하지 못하게 되었습니다.' },
  { id: 'rules', title: '운영 약속을 지키기 어려움', text: '카페의 운영 약속을 함께 지키기 어려운 상황이 확인되어, 회원 자격을 정중히 종료합니다.' },
  { id: 'request', title: '본인 요청', text: '요청하신 대로 회원 가입을 취소했습니다. 이용해 주셔서 감사합니다.' },
]

function letter(name: string, action: string, reason: string) {
  return `${name} 님께\n\nPlastic Cafe를 이용해 주셔서 감사합니다.\n회원 ${action}을 아래와 같이 정중히 안내드립니다.\n\n${reason}\n\n이미 나누어 주신 이야기에는 감사드립니다.\n다시 참여를 원하시면 asiafield@msn.com 으로 연락해 주세요.\n\nPlastic Cafe 운영자 유현\nasiafield@msn.com`
}

function Pages({ page, total, size, onChange }: { page: number; total: number; size: number; onChange: (next: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size))
  if (pages <= 1) return null
  const start = Math.max(1, Math.min(page - 4, pages - 9))
  const end = Math.min(pages, start + 9)
  const nums = Array.from({ length: end - start + 1 }, (_, index) => start + index)
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
      {page > 1 && <button type="button" onClick={() => onChange(page - 1)} className="text-sm px-2">이전</button>}
      {nums.map((number) => (
        <button key={number} type="button" onClick={() => onChange(number)} className="w-8 h-8 rounded-full text-sm" style={{ background: number === page ? '#8a5a32' : '#fff', color: number === page ? '#fff' : '#3b2a1d', border: '1px solid #eadfD2' }}>{number}</button>
      ))}
      {page < pages && <button type="button" onClick={() => onChange(page + 1)} className="text-sm px-2">다음</button>}
    </div>
  )
}

export default function AdminPage() {
  const [ready, setReady] = useState(false)
  const [allowed, setAllowed] = useState(false)
  const [mine, setMine] = useState('')
  const [people, setPeople] = useState<Profile[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [postTotal, setPostTotal] = useState(0)
  const [postPage, setPostPage] = useState(1)
  const [visits, setVisits] = useState<Visit[]>([])
  const [visitTotal, setVisitTotal] = useState(0)
  const [visitPage, setVisitPage] = useState(1)
  const [size, setSize] = useState(10)
  const [tasks, setTasks] = useState<Task[]>([])
  const [note, setNote] = useState('')
  const [message, setMessage] = useState('')
  const [reasonOf, setReasonOf] = useState<Record<string, string>>({})

  const loadPeople = async () => {
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return setReady(true)
    setMine(auth.user.id)
    const { data: me } = await supabase.from('profiles').select('is_admin').eq('id', auth.user.id).single()
    if (!me?.is_admin) return setReady(true)
    setAllowed(true)
    const [users, jobs] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('admin_tasks').select('*').order('created_at', { ascending: false }),
    ])
    setPeople((users.data || []) as Profile[])
    setTasks((jobs.data || []) as Task[])
    setReady(true)
  }

  useEffect(() => { loadPeople() }, [])

  useEffect(() => {
    if (!allowed) return
    const supabase = createClient()
    const from = (visitPage - 1) * size
    supabase.from('site_visits').select('id, visited_at, ip, country_header, city, path, timezone, referrer', { count: 'exact' }).order('visited_at', { ascending: false }).range(from, from + size - 1).then(({ data, count }) => {
      setVisits((data || []) as Visit[])
      setVisitTotal(count || 0)
    })
  }, [allowed, visitPage, size])

  useEffect(() => {
    if (!allowed) return
    const supabase = createClient()
    const from = (postPage - 1) * size
    supabase.from('posts').select('id, title, created_at, view_count, like_count, user_id', { count: 'exact' }).order('created_at', { ascending: false }).range(from, from + size - 1).then(({ data, count }) => {
      setPosts((data || []) as Post[])
      setPostTotal(count || 0)
    })
  }, [allowed, postPage, size])

  const savePerson = async (person: Profile, patch: Partial<Profile>) => {
    const supabase = createClient()
    const { error } = await supabase.from('profiles').update(patch).eq('id', person.id)
    setMessage(error ? error.message : '저장했습니다.')
    if (!error) setPeople((prev) => prev.map((item) => item.id === person.id ? { ...item, ...patch } : item))
  }

  const addTask = async () => {
    const body = note.trim()
    if (!body) return
    const supabase = createClient()
    const { error } = await supabase.from('admin_tasks').insert({ body })
    setMessage(error ? error.message : '할 일을 넣었습니다.')
    if (!error) { setNote(''); loadPeople() }
  }

  const toggleTask = async (task: Task) => {
    const supabase = createClient()
    await supabase.from('admin_tasks').update({ done: !task.done }).eq('id', task.id)
    setTasks((prev) => prev.map((item) => item.id === task.id ? { ...item, done: !item.done } : item))
  }

  const notify = async (person: Profile, action: string) => {
    const reason = reasons.find((item) => item.id === (reasonOf[person.id] || 'quiet')) || reasons[0]
    const name = person.full_name || person.nickname || '회원'
    const body = letter(name, action, reason.text)
    const supabase = createClient()
    await supabase.from('notifications').insert({ user_id: person.id, message: body, is_read: false })
    const email = person.login_email || person.contact_email || ''
    if (email) window.location.href = `mailto:${email}?subject=${encodeURIComponent('Plastic Cafe 회원 안내')}&body=${encodeURIComponent(body)}`
    return email
  }

  const cancelApproval = async (person: Profile) => {
    if (person.id === mine) return setMessage('본인 계정은 취소할 수 없습니다.')
    const email = await notify(person, '승인 취소')
    const supabase = createClient()
    const { error } = await supabase.from('profiles').update({ approved: false }).eq('id', person.id)
    setMessage(error ? error.message : email ? '승인을 취소했습니다. 알림에 남겼고, 메일 창이 열립니다. 보내기를 누르세요.' : '승인을 취소하고 알림에 남겼습니다. 메일 주소가 없어 메일은 열리지 않았습니다.')
    if (!error) setPeople((prev) => prev.map((item) => item.id === person.id ? { ...item, approved: false } : item))
  }

  const removeMember = async (person: Profile) => {
    if (person.id === mine || person.is_admin) return setMessage('관리자 계정은 지우지 않습니다.')
    const reason = reasons.find((item) => item.id === (reasonOf[person.id] || 'quiet')) || reasons[0]
    if (!confirm(`${person.full_name || person.nickname} 님의 가입을 취소할까요?\n이유: ${reason.title}`)) return
    const email = await notify(person, '가입 취소')
    const supabase = createClient()
    const { error } = await supabase.rpc('remove_member', { target: person.id })
    setMessage(error ? error.message : email ? '가입을 취소했습니다. 메일 창에서 안내문을 보내세요.' : '가입을 취소했습니다. 메일 주소가 없습니다.')
    if (!error) setPeople((prev) => prev.filter((item) => item.id !== person.id))
  }

  if (!ready) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8 max-w-xl mx-auto"><h1 className="text-2xl font-bold mb-3">관리자</h1><p>관리자로 로그인한 뒤에 열 수 있습니다.</p></div>

  const waiting = people.filter((person) => person.email_confirmed_at && !person.approved && !person.is_admin)
  const nameOf = (id: string) => people.find((person) => person.id === id)?.full_name || people.find((person) => person.id === id)?.nickname || '회원'

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">관리자</h1>
      <p className="text-sm">이메일 확인된 승인 대기 {waiting.length}명 · 회원 {people.length}명 · 들어온 기록 {visitTotal}건 · 글 {postTotal}건</p>
      {message && <p className="text-sm text-[#8a5a32]">{message}</p>}

      <section className="card p-5 space-y-3">
        <h2 className="font-semibold">할 일</h2>
        <div className="flex gap-2">
          <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="처리할 내용을 적으세요" className="flex-1 px-3 py-2 border border-[#eadfD2] rounded-xl bg-white" />
          <button type="button" onClick={addTask} className="btn-primary" style={{ color: '#fff' }}>추가</button>
        </div>
        {tasks.map((task) => (
          <label key={task.id} className="flex gap-2 text-sm">
            <input type="checkbox" checked={task.done} onChange={() => toggleTask(task)} />
            <span className={task.done ? 'line-through opacity-60' : ''}>{task.body}</span>
          </label>
        ))}
        {tasks.length === 0 && <p className="text-sm">적힌 할 일이 없습니다.</p>}
      </section>

      <section className="card p-5 space-y-4">
        <h2 className="font-semibold">등급 승인</h2>
        <p className="text-sm">이메일 확인이 끝난 회원만 가입 신청으로 봅니다. 확인 시각과 이메일이 함께 표시됩니다.</p>
        {people.map((person) => (
          <article key={person.id} className="border-b border-[#f0e6da] pb-4">
            <p className="font-medium">{person.full_name || person.nickname || '이름 없음'} {!person.approved && !person.is_admin && person.email_confirmed_at && <span className="text-xs text-[#8a5a32]">승인 대기</span>} {person.is_admin && <span className="text-xs">관리자</span>}</p>
            <p className="text-xs mt-1">{person.email_confirmed_at ? `이메일 확인됨 · ${new Date(person.email_confirmed_at).toLocaleString('ko-KR')} · ${person.login_email || person.contact_email || ''}` : '이메일 확인 전 · 확인 전에는 가입 신청으로 보지 않습니다.'}</p>
            <p className="text-xs text-[#6d5848] mt-1">{person.company_name || '회사 없음'} · {person.department || '-'} · {person.job_title || '-'} · {person.phone || '전화 없음'}</p>
            {person.intro && <p className="text-sm mt-2 leading-7">{person.intro}</p>}
            <div className="mt-2 flex flex-wrap gap-2 items-center">
              <select value={person.member_level || 'student'} onChange={(event) => savePerson(person, { member_level: event.target.value })} className="border border-[#eadfD2] rounded-lg px-2 py-1 text-sm bg-white">
                {levels.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
              </select>
              {person.email_confirmed_at && <button type="button" onClick={() => savePerson(person, { approved: true })} className="text-sm rounded-full px-3 py-1 text-white" style={{ background: person.approved ? '#8a5a32' : '#9aa' }}>{person.approved ? '승인됨' : '승인'}</button>}
              <span className="text-xs">{levelName(person.member_level)}</span>
            </div>
            {!person.is_admin && person.id !== mine && (
              <div className="mt-2 flex flex-wrap gap-2 items-center">
                <select value={reasonOf[person.id] || 'quiet'} onChange={(event) => setReasonOf((prev) => ({ ...prev, [person.id]: event.target.value }))} className="border border-[#eadfD2] rounded-lg px-2 py-1 text-sm bg-white">
                  {reasons.map((reason) => <option key={reason.id} value={reason.id}>{reason.title}</option>)}
                </select>
                <button type="button" onClick={() => cancelApproval(person)} className="text-sm">승인 취소</button>
                <button type="button" onClick={() => removeMember(person)} className="text-sm text-red-600">가입 취소</button>
              </div>
            )}
          </article>
        ))}
      </section>

      <section className="card p-5">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h2 className="font-semibold">회원 관리 · 한 일</h2>
          <select value={size} onChange={(event) => { setSize(Number(event.target.value)); setVisitPage(1); setPostPage(1) }} className="border border-[#eadfD2] rounded-lg px-2 py-1 text-sm bg-white">
            <option value={10}>10개</option>
            <option value={20}>20개</option>
            <option value={100}>100개</option>
          </select>
        </div>
        <p className="text-sm mb-3">회원이 올린 글입니다. 지우지 않고, 고른 개수만 보여 줍니다.</p>
        {posts.map((post) => (
          <p key={post.id} className="text-sm py-2 border-b border-[#f0e6da]">
            <a href={'/posts/' + post.id}>{post.title}</a>
            <span className="block text-xs text-[#6d5848]">{nameOf(post.user_id)} · {new Date(post.created_at).toLocaleString('ko-KR')} · 조회 {post.view_count || 0} · 추천 {post.like_count || 0}</span>
          </p>
        ))}
        {posts.length === 0 && <p className="text-sm">글이 없습니다.</p>}
        <Pages page={postPage} total={postTotal} size={size} onChange={setPostPage} />
      </section>

      <section className="card p-5">
        <h2 className="font-semibold mb-1">들어온 기록</h2>
        <p className="text-sm mb-3">이 기록은 지우지 않습니다. 전체 {visitTotal}건 중 이 장에 {visits.length}건입니다. US San Jose와 vercel.app은 서버가 사이트를 확인한 기록입니다.</p>
        {visits.map((visit) => (
          <p key={visit.id} className="text-sm py-2 border-b border-[#f0e6da]">
            {new Date(visit.visited_at).toLocaleString('ko-KR')} · {visit.country_header || '-'} {visit.city || ''} · {visit.ip || '-'}
            <span className="block text-xs text-[#6d5848]">{visit.path || '/'} · {visit.timezone || '-'} · {visit.referrer || '주소 직접 입력'}</span>
          </p>
        ))}
        {visits.length === 0 && <p className="text-sm">아직 없습니다.</p>}
        <Pages page={visitPage} total={visitTotal} size={size} onChange={setVisitPage} />
      </section>
    </div>
  )
}
