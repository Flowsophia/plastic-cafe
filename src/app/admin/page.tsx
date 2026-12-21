'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Profile = { id: string; nickname?: string | null; full_name?: string | null; phone?: string | null; company_name?: string | null; job_title?: string | null; department?: string | null; intro?: string | null; member_level?: string | null; approved?: boolean | null; is_admin?: boolean | null; created_at?: string | null; login_email?: string | null; contact_email?: string | null; email_confirmed_at?: string | null }
type Post = { id: string; title: string; created_at: string; view_count: number | null; like_count: number | null; user_id: string }
type Visit = { id: string; visited_at: string; ip: string | null; country_header: string | null; city: string | null; path: string | null; timezone: string | null; referrer: string | null }
type Task = { id: string; body: string; done: boolean; created_at: string; due_on?: string | null; start_on?: string | null; end_on?: string | null; importance?: string | null; company?: string | null; material?: string | null; remind_at?: string | null; reminded?: boolean | null; owner_id?: string | null }
type Archive = { id: string; full_name?: string | null; nickname?: string | null; email?: string | null; phone?: string | null; company_name?: string | null; member_level?: string | null; reason?: string | null; posts_text?: string | null; deleted_at: string; retain_until: string }
type Sign = { id: string; email: string | null; last_sign_in_at: string | null }

const levels = [
  { id: 'manager', name: '매니저' },
  { id: 'staff', name: '스태프' },
  { id: 'expert', name: '전문가' },
  { id: 'semi', name: '준전문가' },
  { id: 'industry', name: '업종 종사자' },
  { id: 'student', name: '학생' },
]
const importances = ['낮음', '보통', '중요', '긴급']
const levelName = (id?: string | null) => levels.find((item) => item.id === id)?.name || '미정'
const reasons = [
  { id: 'quiet', title: '오랜 기간 방문이 없음', text: '오랫동안 카페에 들어오지 않으셔서, 회원 자리를 정중히 정리하게 되었습니다.' },
  { id: 'inactive', title: '활동이 이어지지 않음', text: '가입 이후 글과 대화가 이어지지 않아, 이번에는 회원 자격을 거두게 되었습니다. 부족하다는 뜻이 아니라, 활동 중인 회원 위주로 자리를 두기로 한 것입니다.' },
  { id: 'unverified', title: '등급 자료가 확인되지 않음', text: '등급을 확인하는 데 필요한 자료가 확인되지 않아, 이번 가입을 더 진행하지 못하게 되었습니다.' },
  { id: 'rules', title: '운영 약속을 지키기 어려움', text: '카페의 운영 약속을 함께 지키기 어려운 상황이 확인되어, 회원 자격을 정중히 종료합니다.' },
  { id: 'request', title: '본인 요청', text: '요청하신 대로 회원 가입을 취소했습니다. 이용해 주셔서 감사합니다.' },
]
const emptyTask = { body: '', due_on: '', start_on: '', end_on: '', importance: '보통', company: '', material: '', remind_at: '' }
const isOwner = (person: { is_admin?: boolean | null; member_level?: string | null }) => !!person.is_admin && person.member_level !== 'manager' && person.member_level !== 'staff'
const isTeam = (person: { is_admin?: boolean | null; member_level?: string | null }) => !!person.is_admin || person.member_level === 'manager' || person.member_level === 'staff'
const todaySeoul = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' })
const taskState = (task: Task) => (task.reminded || (task.due_on && task.due_on < todaySeoul()) ? '한 일' : '할 일')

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
      {nums.map((number) => <button key={number} type="button" onClick={() => onChange(number)} className="w-8 h-8 rounded-full text-sm" style={{ background: number === page ? '#8a5a32' : '#fff', color: number === page ? '#fff' : '#3b2a1d', border: '1px solid #eadfD2' }}>{number}</button>)}
      {page < pages && <button type="button" onClick={() => onChange(page + 1)} className="text-sm px-2">다음</button>}
    </div>
  )
}
function localInput(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
function TaskList({ rows }: { rows: Task[] }) {
  if (rows.length === 0) return <p className="text-sm text-[#6d5848]">등록한 일정이 없습니다.</p>
  return rows.map((task) => (
    <p key={task.id} className="text-sm py-2">
      <span className="text-[#8a5a32]">{taskState(task)}</span> · {task.importance || '보통'} · {task.body}
      <span className="block text-xs text-[#6d5848]">기간 {task.start_on || '-'} ~ {task.end_on || '-'} · 마감 {task.due_on || '-'} · {task.company || '업체 없음'} · {task.material || '자료 없음'}</span>
    </p>
  ))
}

export default function AdminPage() {
  const [ready, setReady] = useState(false)
  const [allowed, setAllowed] = useState(false)
  const [role, setRole] = useState<'owner' | 'manager' | 'staff'>('staff')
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
  const [teamTasks, setTeamTasks] = useState<Task[]>([])
  const [form, setForm] = useState(emptyTask)
  const [editing, setEditing] = useState('')
  const [message, setMessage] = useState('')
  const [reasonOf, setReasonOf] = useState<Record<string, string>>({})
  const [signs, setSigns] = useState<Record<string, string | null>>({})
  const [archives, setArchives] = useState<Archive[]>([])
  const field = 'w-full px-3 py-2 border border-[#eadfD2] rounded-xl bg-white text-sm'
  const ownerMode = role === 'owner'
  const managerMode = role === 'manager'
  const choices = ownerMode ? levels : managerMode ? levels.filter((level) => level.id !== 'manager') : levels.filter((level) => level.id !== 'manager' && level.id !== 'staff')

  const loadPeople = async () => {
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return setReady(true)
    setMine(auth.user.id)
    const { data: me } = await supabase.from('profiles').select('is_admin, member_level').eq('id', auth.user.id).single()
    if (!me || !isTeam(me)) return setReady(true)
    const nextRole = isOwner(me) ? 'owner' : me.member_level === 'manager' ? 'manager' : 'staff'
    setRole(nextRole)
    setAllowed(true)
    const jobs = nextRole === 'owner'
      ? supabase.from('admin_tasks').select('*').order('due_on', { ascending: true })
      : supabase.from('admin_tasks').select('*').eq('owner_id', auth.user.id).order('due_on', { ascending: true })
    const [users, taskRows, old, seen] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      jobs,
      nextRole === 'owner' ? supabase.from('member_archives').select('*').order('deleted_at', { ascending: false }) : Promise.resolve({ data: [] }),
      supabase.rpc('admin_signins'),
    ])
    const list = (taskRows.data || []) as Task[]
    setPeople((users.data || []) as Profile[])
    setTasks(list.filter((task) => task.owner_id === auth.user.id))
    setTeamTasks(nextRole === 'owner' ? list.filter((task) => task.owner_id && task.owner_id !== auth.user.id) : [])
    setArchives((old.data || []) as Archive[])
    const map: Record<string, string | null> = {}
    ;((seen.data || []) as Sign[]).forEach((row) => { map[row.id] = row.last_sign_in_at })
    setSigns(map)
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
    const { error } = await supabase.rpc('staff_save_member', {
      target: person.id,
      new_level: patch.member_level ?? null,
      new_approved: patch.approved ?? null,
    })
    setMessage(error ? error.message : '저장했습니다.')
    if (!error) {
      const next = { ...patch }
      if (patch.member_level === 'manager' || patch.member_level === 'staff') next.approved = true
      setPeople((prev) => prev.map((item) => item.id === person.id ? { ...item, ...next } : item))
    }
  }
  const saveTask = async () => {
    if (!form.body.trim()) return setMessage('할 일을 적으세요.')
    const supabase = createClient()
    const row = {
      owner_id: mine, body: form.body.trim(), due_on: form.due_on || null, start_on: form.start_on || null, end_on: form.end_on || null,
      importance: form.importance, company: form.company || null, material: form.material || null,
      remind_at: form.remind_at ? new Date(form.remind_at).toISOString() : null, reminded: false,
    }
    const { error } = editing
      ? await supabase.from('admin_tasks').update(row).eq('id', editing).eq('owner_id', mine)
      : await supabase.from('admin_tasks').insert(row)
    setMessage(error ? error.message : editing ? '일정을 고쳤습니다.' : '일정을 넣었습니다.')
    if (!error) { setForm(emptyTask); setEditing(''); loadPeople() }
  }
  const editTask = (task: Task) => {
    setEditing(task.id)
    setForm({
      body: task.body || '', due_on: task.due_on || '', start_on: task.start_on || '', end_on: task.end_on || '',
      importance: task.importance || '보통', company: task.company || '', material: task.material || '', remind_at: localInput(task.remind_at),
    })
  }
  const removeTask = async (id: string) => {
    if (!confirm('이 일정을 지울까요?')) return
    const supabase = createClient()
    const { error } = await supabase.from('admin_tasks').delete().eq('id', id).eq('owner_id', mine)
    setMessage(error ? error.message : '일정을 지웠습니다.')
    if (!error) loadPeople()
  }
  const mailTask = (task: Task) => {
    const body = `일정 알림\n할 일: ${task.body}\n중요도: ${task.importance || '보통'}\n기간: ${task.start_on || '-'} ~ ${task.end_on || '-'}\n마감: ${task.due_on || '-'}\n업체: ${task.company || '-'}\n자료: ${task.material || '-'}`
    window.location.href = `mailto:asiafield@msn.com?subject=${encodeURIComponent('Plastic Cafe 일정')}&body=${encodeURIComponent(body)}`
    createClient().from('admin_tasks').update({ reminded: true }).eq('id', task.id).eq('owner_id', mine).then(() => loadPeople())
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
    if (person.id === mine || isOwner(person)) return setMessage('운영자 계정은 취소할 수 없습니다.')
    const email = await notify(person, '승인 취소')
    const supabase = createClient()
    const { error } = await supabase.rpc('staff_save_member', { target: person.id, new_level: null, new_approved: false })
    setMessage(error ? error.message : email ? '승인을 취소했습니다. 메일 창에서 보내기를 누르세요.' : '승인을 취소했습니다. 메일 주소가 없습니다.')
    if (!error) setPeople((prev) => prev.map((item) => item.id === person.id ? { ...item, approved: false } : item))
  }
  const removeMember = async (person: Profile) => {
    if (person.id === mine || isOwner(person)) return setMessage('운영자 계정은 지우지 않습니다.')
    const reason = reasons.find((item) => item.id === (reasonOf[person.id] || 'quiet')) || reasons[0]
    if (!confirm(`${person.full_name || person.nickname} 님의 가입을 취소할까요?\n이유: ${reason.title}\n가입 기록은 1년 보관됩니다.`)) return
    const supabase = createClient()
    const { error } = await supabase.rpc('remove_member', { target: person.id, why: reason.title })
    setMessage(error ? error.message : '가입을 취소하고 1년 보관 기록에 남겼습니다.')
    if (!error) { setPeople((prev) => prev.filter((item) => item.id !== person.id)); loadPeople() }
  }
  const purgeArchives = async () => {
    const supabase = createClient()
    const { error } = await supabase.from('member_archives').delete().lt('retain_until', new Date().toISOString())
    setMessage(error ? error.message : '1년이 지난 삭제 기록을 지웠습니다.')
    if (!error) loadPeople()
  }

  if (!ready) return <p className="text-center py-10">확인 중...</p>
  if (!allowed) return <div className="card p-8 max-w-xl mx-auto"><h1 className="text-2xl font-bold mb-3">관리</h1><p>운영자, 매니저 또는 스태프로 로그인한 뒤에 열 수 있습니다.</p></div>

  const waiting = people.filter((person) => person.email_confirmed_at && !person.approved && !isTeam(person))
  const nameOf = (id: string) => people.find((person) => person.id === id)?.full_name || people.find((person) => person.id === id)?.nickname || '회원'
  const dueMail = tasks.filter((task) => task.remind_at && !task.reminded && new Date(task.remind_at) <= new Date())
  const managers = people.filter((person) => person.member_level === 'manager')
  const staffers = people.filter((person) => person.member_level === 'staff')
  const title = ownerMode ? '관리자' : managerMode ? '매니저' : '스태프'

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-sm">{ownerMode ? '운영자 화면입니다. 매니저와 스태프 일정은 아래에서 보기만 합니다.' : '회원 자격과 본인 소통은 그대로입니다. 승인, 본인 일정, 회원 관리, 들어온 기록, 뉴스 수정이 가능합니다. 다른 사람의 일정은 보이지 않습니다.'}</p>
      <p className="text-sm">이메일 확인된 승인 대기 {waiting.length}명 · 회원 {people.length}명 · 들어온 기록 {visitTotal}건 · 글 {postTotal}건{ownerMode ? ` · 삭제 보관 ${archives.length}건` : ''}</p>
      {message && <p className="text-sm text-[#8a5a32]">{message}</p>}

      <section className="card p-5 space-y-3">
        <h2 className="font-semibold">본인 일정</h2>
        <p className="text-sm">이 일정은 본인만 보고 고칩니다.</p>
        {dueMail.map((task) => (
          <div key={task.id} className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm flex justify-between gap-3">
            <span>예약 시각이 되었습니다. {task.body}</span>
            <button type="button" onClick={() => mailTask(task)} className="text-[#8a5a32] shrink-0">메일 보내기</button>
          </div>
        ))}
        <input value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} placeholder="무엇을 할지" className={field} />
        <div className="grid sm:grid-cols-3 gap-2">
          <label className="text-xs">시작<input type="date" value={form.start_on} onChange={(event) => setForm({ ...form, start_on: event.target.value })} className={field} /></label>
          <label className="text-xs">끝<input type="date" value={form.end_on} onChange={(event) => setForm({ ...form, end_on: event.target.value })} className={field} /></label>
          <label className="text-xs">마감<input type="date" value={form.due_on} onChange={(event) => setForm({ ...form, due_on: event.target.value })} className={field} /></label>
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          <label className="text-xs">중요도
            <select value={form.importance} onChange={(event) => setForm({ ...form, importance: event.target.value })} className={field}>
              {importances.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="text-xs">메일 예약<input type="datetime-local" value={form.remind_at} onChange={(event) => setForm({ ...form, remind_at: event.target.value })} className={field} /></label>
        </div>
        <input value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} placeholder="관련 업체" className={field} />
        <input value={form.material} onChange={(event) => setForm({ ...form, material: event.target.value })} placeholder="관련 자료" className={field} />
        <div className="flex gap-2">
          <button type="button" onClick={saveTask} className="btn-primary" style={{ color: '#fff' }}>{editing ? '변경 저장' : '일정 추가'}</button>
          {editing && <button type="button" onClick={() => { setEditing(''); setForm(emptyTask) }} className="text-sm">취소</button>}
        </div>
        {tasks.map((task) => (
          <article key={task.id} className="border-t border-[#f0e6da] pt-3 text-sm">
            <p className="font-medium">{taskState(task)} · {task.importance || '보통'} · {task.body}</p>
            <p className="text-xs text-[#6d5848]">기간 {task.start_on || '-'} ~ {task.end_on || '-'} · 마감 {task.due_on || '-'} · {task.company || '업체 없음'} · {task.material || '자료 없음'}</p>
            {task.remind_at && <p className="text-xs">메일 예약 {new Date(task.remind_at).toLocaleString('ko-KR')} {task.reminded ? '· 보냄' : ''}</p>}
            <div className="flex gap-3 mt-1">
              <button type="button" onClick={() => editTask(task)} className="text-sm">변경</button>
              <button type="button" onClick={() => removeTask(task.id)} className="text-sm text-red-600">삭제</button>
            </div>
          </article>
        ))}
        {tasks.length === 0 && <p className="text-sm">일정이 없습니다.</p>}
      </section>

      {ownerMode && (
        <section className="card p-5 space-y-4">
          <h2 className="font-semibold">매니저와 스태프의 한 일, 할 일</h2>
          <p className="text-sm">운영자와 매니저가 맡긴 일입니다. 여기서는 보기만 합니다.</p>
          <h3 className="font-medium">매니저</h3>
          {managers.length === 0 && <p className="text-sm text-[#6d5848]">매니저가 없습니다.</p>}
          {managers.map((person) => (
            <article key={person.id} className="border-t border-[#f0e6da] pt-3">
              <p className="font-medium">{person.full_name || person.nickname || '매니저'}</p>
              <TaskList rows={teamTasks.filter((task) => task.owner_id === person.id)} />
            </article>
          ))}
          <h3 className="font-medium pt-2">스태프</h3>
          {staffers.length === 0 && <p className="text-sm text-[#6d5848]">스태프가 없습니다.</p>}
          {staffers.map((person) => (
            <article key={person.id} className="border-t border-[#f0e6da] pt-3">
              <p className="font-medium">{person.full_name || person.nickname || '스태프'}</p>
              <TaskList rows={teamTasks.filter((task) => task.owner_id === person.id)} />
            </article>
          ))}
        </section>
      )}

      <section className="card p-5 space-y-4">
        <h2 className="font-semibold">등급 승인</h2>
        <p className="text-sm">{ownerMode ? '매니저와 스태프를 지정할 수 있습니다.' : managerMode ? '스태프를 지정할 수 있습니다. 매니저와 운영자는 바꿀 수 없습니다.' : '일반 회원의 승인과 등급만 바꿀 수 있습니다.'}</p>
        {people.map((person) => {
          const locked = isOwner(person) || (managerMode && person.member_level === 'manager') || (!ownerMode && !managerMode && (person.member_level === 'manager' || person.member_level === 'staff'))
          return (
            <article key={person.id} className="border-b border-[#f0e6da] pb-4">
              <p className="font-medium">{person.full_name || person.nickname || '이름 없음'} {!person.approved && !isTeam(person) && person.email_confirmed_at && <span className="text-xs text-[#8a5a32]">승인 대기</span>} {person.member_level === 'manager' && <span className="text-xs"> 매니저</span>} {person.member_level === 'staff' && <span className="text-xs"> 스태프</span>} {isOwner(person) && <span className="text-xs"> 관리자</span>}</p>
              <p className="text-xs mt-1">{person.email_confirmed_at ? `이메일 확인됨 · ${new Date(person.email_confirmed_at).toLocaleString('ko-KR')} · ${person.login_email || person.contact_email || ''}` : '이메일 확인 전 · 확인 전에는 가입 신청으로 보지 않습니다.'}</p>
              <p className="text-xs text-[#6d5848]">최근 접속 {signs[person.id] ? new Date(signs[person.id] as string).toLocaleString('ko-KR') : '아직 없음'}</p>
              <p className="text-xs text-[#6d5848] mt-1">{person.company_name || '회사 없음'} · {person.department || '-'} · {person.job_title || '-'} · {person.phone || '전화 없음'}</p>
              {person.intro && <p className="text-sm mt-2 leading-7">{person.intro}</p>}
              {!locked && (
                <div className="mt-2 flex flex-wrap gap-2 items-center">
                  <select value={choices.some((level) => level.id === person.member_level) ? person.member_level || 'student' : 'student'} onChange={(event) => savePerson(person, { member_level: event.target.value })} className="border border-[#eadfD2] rounded-lg px-2 py-1 text-sm bg-white">
                    {choices.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
                  </select>
                  {person.email_confirmed_at && <button type="button" onClick={() => savePerson(person, { approved: true })} className="text-sm rounded-full px-3 py-1 text-white" style={{ background: person.approved ? '#8a5a32' : '#9aa' }}>{person.approved ? '승인됨' : '승인'}</button>}
                  <span className="text-xs">{levelName(person.member_level)}</span>
                </div>
              )}
              {!locked && person.id !== mine && (
                <div className="mt-2 flex flex-wrap gap-2 items-center">
                  <select value={reasonOf[person.id] || 'quiet'} onChange={(event) => setReasonOf((prev) => ({ ...prev, [person.id]: event.target.value }))} className="border border-[#eadfD2] rounded-lg px-2 py-1 text-sm bg-white">
                    {reasons.map((reason) => <option key={reason.id} value={reason.id}>{reason.title}</option>)}
                  </select>
                  <button type="button" onClick={() => cancelApproval(person)} className="text-sm">승인 취소</button>
                  <button type="button" onClick={() => removeMember(person)} className="text-sm text-red-600">가입 취소</button>
                </div>
              )}
            </article>
          )
        })}
      </section>

      <section className="card p-5">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h2 className="font-semibold">회원 관리 · 한 일</h2>
          <select value={size} onChange={(event) => { setSize(Number(event.target.value)); setVisitPage(1); setPostPage(1) }} className="border border-[#eadfD2] rounded-lg px-2 py-1 text-sm bg-white">
            <option value={10}>10개</option><option value={20}>20개</option><option value={100}>100개</option>
          </select>
        </div>
        {posts.map((post) => (
          <p key={post.id} className="text-sm py-2 border-b border-[#f0e6da]"><a href={'/posts/' + post.id}>{post.title}</a><span className="block text-xs text-[#6d5848]">{nameOf(post.user_id)} · {new Date(post.created_at).toLocaleString('ko-KR')} · 조회 {post.view_count || 0}</span></p>
        ))}
        {posts.length === 0 && <p className="text-sm">글이 없습니다.</p>}
        <Pages page={postPage} total={postTotal} size={size} onChange={setPostPage} />
      </section>

      <section className="card p-5">
        <h2 className="font-semibold mb-1">들어온 기록</h2>
        <p className="text-sm mb-3">이 기록은 지우지 않습니다. 전체 {visitTotal}건입니다.</p>
        {visits.map((visit) => (
          <p key={visit.id} className="text-sm py-2 border-b border-[#f0e6da]">{new Date(visit.visited_at).toLocaleString('ko-KR')} · {visit.country_header || '-'} {visit.city || ''} · {visit.ip || '-'}<span className="block text-xs text-[#6d5848]">{visit.path || '/'} · {visit.referrer || '주소 직접 입력'}</span></p>
        ))}
        <Pages page={visitPage} total={visitTotal} size={size} onChange={setVisitPage} />
      </section>

      {ownerMode && (
        <section className="card p-5 space-y-3">
          <h2 className="font-semibold">삭제한 회원 보관</h2>
          <p className="text-sm">삭제한 아이디와 가입 정보는 삭제일부터 1년 보관합니다. 이 칸은 운영자만 봅니다.</p>
          {archives.map((row) => {
            const expired = new Date(row.retain_until) <= new Date()
            return (
              <article key={row.id} className="text-sm border-t border-[#f0e6da] pt-3">
                <p className="font-medium">{row.full_name || row.nickname || '이름 없음'} · {row.email || '이메일 없음'}</p>
                <p className="text-xs text-[#6d5848]">{row.company_name || '-'} · {levelName(row.member_level)} · {row.phone || '-'} · {row.reason || '-'}</p>
                <p className="text-xs">삭제 {new Date(row.deleted_at).toLocaleDateString('ko-KR')} · 보관 기한 {new Date(row.retain_until).toLocaleDateString('ko-KR')} {expired ? '· 기한 지남' : '· 보관 중'}</p>
                {row.posts_text && <p className="whitespace-pre-wrap text-xs mt-1">{row.posts_text}</p>}
              </article>
            )
          })}
          {archives.length === 0 && <p className="text-sm">삭제한 회원이 없습니다.</p>}
          <button type="button" onClick={purgeArchives} className="text-sm">1년이 지난 보관만 삭제</button>
        </section>
      )}
    </div>
  )
}
