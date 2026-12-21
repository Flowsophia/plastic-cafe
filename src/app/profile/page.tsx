'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Person = { id: string; full_name?: string | null; nickname?: string | null; is_admin?: boolean | null; member_level?: string | null; approved?: boolean | null; avatar_url?: string | null }
type Note = { id: string; from_id: string; to_id: string; body: string; created_at: string }
type Alert = { id: string; from_id: string; body: string; created_at: string }
type Guest = { userId: string }
type Meeting = { id: string; host_id: string; program_label: string | null; link: string | null; starts_at: string; duration_min: number; status: string | null; meeting_people?: { user_id: string | null; display_name: string | null }[] }
type Inbox = { id: string; notice_id: string; user_id: string; status: string; reply: string | null; notices: { title?: string | null; body: string; needs_approval: boolean; created_at: string; audience: string } | null }
type Sent = { id: string; title?: string | null; body: string; audience: string; needs_approval: boolean; created_at: string; notice_inbox: { id: string; user_id: string; status: string; reply: string | null }[] }

const programs = [
  { id: 'zoom', name: 'Zoom', minutes: 40, hint: '무료 계정은 3명 이상이면 40분에 끝납니다.' },
  { id: 'teams', name: 'Microsoft Teams', minutes: 60, hint: '무료 모임은 60분입니다.' },
  { id: 'meet', name: 'Google Meet', minutes: 60, hint: '무료 계정은 3명 이상이면 60분입니다.' },
  { id: 'webex', name: 'Cisco Webex', minutes: 40, hint: '무료 회의는 40분입니다.' },
  { id: 'jitsi', name: 'Jitsi Meet', minutes: 120, hint: '공개 주소로 들어갈 수 있습니다. 길면 끊길 수 있어 2시간을 넘기지 않습니다.' },
  { id: 'discord', name: 'Discord', minutes: 180, hint: '음성·영상에 40분 제한은 없습니다. 자리는 3시간까지입니다.' },
  { id: 'kakao', name: '카카오톡 페이스톡', minutes: 180, hint: '카카오 정책에 따릅니다. 자리는 3시간까지입니다.' },
  { id: 'facetime', name: 'FaceTime', minutes: 180, hint: 'Apple 기기끼리 가능합니다. 자리는 3시간까지입니다.' },
  { id: 'other', name: '그 밖의 프로그램', minutes: 40, hint: '아직 목록에 없는 서비스입니다. 무료 시간은 그 회사가 정하고, 사용 책임은 신청한 회원에게 있습니다.' },
]
const steps = [15, 30, 40, 60, 90, 120, 180]
const audiences = [
  { id: 'all', name: '전체' },
  { id: 'manager', name: '매니저' },
  { id: 'staff', name: '스태프' },
  { id: 'expert', name: '전문가' },
  { id: 'semi', name: '준전문가' },
  { id: 'industry', name: '업종 종사자' },
  { id: 'student', name: '학생' },
]
const audienceName = (id: string) => audiences.find((item) => item.id === id)?.name || id

function clockLabel(hour: string) {
  const h = Number(hour)
  const ap = h < 12 ? '오전' : '오후'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${ap} ${h12}시`
}
function whenText(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full', timeStyle: 'short' }).format(date)
}

export default function ProfilePage() {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [userId, setUserId] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [level, setLevel] = useState('')
  const [fullName, setFullName] = useState('')
  const [nickname, setNickname] = useState('')
  const [phone, setPhone] = useState('')
  const [company, setCompany] = useState('')
  const [address, setAddress] = useState('')
  const [mail, setMail] = useState('')
  const [school, setSchool] = useState('')
  const [major, setMajor] = useState('')
  const [bio, setBio] = useState('')
  const [avatar, setAvatar] = useState('')
  const [posts, setPosts] = useState<any[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [target, setTarget] = useState('')
  const [notes, setNotes] = useState<Note[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [programId, setProgramId] = useState('zoom')
  const [otherName, setOtherName] = useState('')
  const [otherMinutes, setOtherMinutes] = useState(40)
  const [meetLink, setMeetLink] = useState('')
  const [meetDate, setMeetDate] = useState('')
  const [meetHour, setMeetHour] = useState('15')
  const [meetMinute, setMeetMinute] = useState('00')
  const [duration, setDuration] = useState(30)
  const [guests, setGuests] = useState<Guest[]>([{ userId: '' }])
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [audience, setAudience] = useState('all')
  const [noticeTitle, setNoticeTitle] = useState('')
  const [noticeBody, setNoticeBody] = useState('')
  const [needYes, setNeedYes] = useState(true)
  const [inbox, setInbox] = useState<Inbox[]>([])
  const [sent, setSent] = useState<Sent[]>([])
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [forwardTo, setForwardTo] = useState<Record<string, string>>({})
  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white'
  const program = programs.find((item) => item.id === programId) || programs[0]
  const maxMinutes = programId === 'other' ? Math.min(180, Math.max(15, otherMinutes || 40)) : program.minutes
  const durationChoices = steps.filter((item) => item <= maxMinutes)

  const loadAlerts = async (mine: string) => {
    const supabase = createClient()
    const { data } = await supabase.from('direct_messages').select('id, from_id, body, created_at').eq('to_id', mine).order('created_at', { ascending: false }).limit(40)
    const seen = new Set<string>()
    const latest: Alert[] = []
    ;((data || []) as Alert[]).forEach((row) => {
      if (seen.has(row.from_id)) return
      seen.add(row.from_id)
      latest.push(row)
    })
    setAlerts(latest)
  }
  const loadNotes = async (mine: string, other: string) => {
    if (!other) return setNotes([])
    const supabase = createClient()
    const { data } = await supabase.from('direct_messages').select('*').or(`and(from_id.eq.${mine},to_id.eq.${other}),and(from_id.eq.${other},to_id.eq.${mine})`).order('created_at', { ascending: true })
    setNotes((data || []) as Note[])
  }
  const loadMeetings = async () => {
    const supabase = createClient()
    const { data } = await supabase.from('meetings').select('id, host_id, program_label, link, starts_at, duration_min, status, meeting_people(user_id, display_name)').order('starts_at', { ascending: true })
    setMeetings((data || []) as Meeting[])
  }
  const loadNotices = async (id: string, admin: boolean) => {
    const supabase = createClient()
    const mine = await supabase.from('notice_inbox').select('id, notice_id, user_id, status, reply, notices(title, body, needs_approval, created_at, audience)').eq('user_id', id)
    setInbox((mine.data || []) as Inbox[])
    if (!admin) return
    const rows = await supabase.from('notices').select('id, title, body, audience, needs_approval, created_at, notice_inbox(id, user_id, status, reply)').eq('from_id', id).order('created_at', { ascending: false })
    setSent((rows.data || []) as Sent[])
  }

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      const user = data.user
      if (!user) { router.push('/login'); return }
      setUserId(user.id)
      let { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (!profile) {
        const created = await supabase.from('profiles').insert({ id: user.id, nickname: user.email?.split('@')[0] }).select().single()
        profile = created.data
      }
      const admin = !!profile?.is_admin
      setIsAdmin(admin)
      setLevel(profile?.member_level || '')
      setFullName(profile?.full_name || '')
      setNickname(profile?.nickname || '')
      setPhone(profile?.phone || '')
      setCompany(profile?.company_name || '')
      setAddress(profile?.address || '')
      setMail(profile?.contact_email || user.email || '')
      setSchool(profile?.school || '')
      setMajor(profile?.major || '')
      setBio(profile?.bio || '')
      setAvatar(profile?.avatar_url || '')
      const writings = await supabase.from('posts').select('id, title, created_at, view_count, like_count').eq('user_id', user.id).order('created_at', { ascending: false })
      setPosts(writings.data || [])
      const members = await supabase.rpc('list_talk_people')
      const list = (members.data || []) as Person[]
      setPeople(list)
      await loadAlerts(user.id)
      const manager = list.find((person) => person.is_admin)
      if (manager) { setTarget(manager.id); loadNotes(user.id, manager.id) }
      await loadMeetings()
      await loadNotices(user.id, admin)
      setReady(true)
    })
  }, [router])

  useEffect(() => {
    if (!userId) return
    const supabase = createClient()
    const channel = supabase
      .channel('inbox-' + userId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: 'to_id=eq.' + userId }, (payload) => {
        const row = payload.new as { from_id?: string; body?: string }
        loadAlerts(userId)
        if (row.from_id && row.from_id === target) loadNotes(userId, row.from_id)
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('Plastic Cafe 메시지', { body: row.body || '새 메시지가 도착했습니다.' })
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [userId, target])

  const save = async () => {
    const supabase = createClient()
    const { error } = await supabase.from('profiles').upsert({
      id: userId, full_name: fullName, nickname, phone, company_name: company,
      address, contact_email: mail, school, major, bio, avatar_url: avatar,
    })
    setMessage(error ? error.message : '저장했습니다.')
  }
  const upload = async (file?: File) => {
    if (!file) return
    const supabase = createClient()
    const path = userId + '/avatar'
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (error) return setMessage(error.message)
    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    const url = data.publicUrl + '?v=' + Date.now()
    setAvatar(url)
    await supabase.from('profiles').update({ avatar_url: url }).eq('id', userId)
    setMessage('사진을 올렸습니다.')
  }
  const send = async () => {
    const body = text.trim()
    if (!body || !target) return
    const supabase = createClient()
    const { error } = await supabase.from('direct_messages').insert({ from_id: userId, to_id: target, body })
    if (error) return setMessage(error.message)
    setText('')
    loadNotes(userId, target)
  }
  const createMeeting = async () => {
    const chosen = Array.from(new Set(guests.map((guest) => guest.userId).filter(Boolean)))
    if (!meetDate || !meetLink.trim() || chosen.length === 0) return setMessage('날짜, 회의 링크, 참가자를 넣으세요.')
    if (duration > maxMinutes) return setMessage('선택한 프로그램의 무료 시간보다 깁니다.')
    const label = programId === 'other' ? (otherName.trim() || '기타 프로그램') : program.name
    const starts = new Date(`${meetDate}T${meetHour}:${meetMinute}:00`)
    const supabase = createClient()
    const { data, error } = await supabase.from('meetings').insert({
      host_id: userId, program: programId, program_label: label, link: meetLink.trim(),
      starts_at: starts.toISOString(), duration_min: duration, status: 'planned',
    }).select('id').single()
    if (error || !data) return setMessage(error?.message || '회의를 만들지 못했습니다.')
    const rows = chosen.map((id) => ({ meeting_id: data.id, user_id: id, display_name: people.find((person) => person.id === id)?.full_name || people.find((person) => person.id === id)?.nickname || '회원' }))
    const peopleError = await supabase.from('meeting_people').insert(rows)
    if (peopleError.error) return setMessage(peopleError.error.message)
    const body = `화상회의 안내\n프로그램: ${label}\n시간: ${whenText(starts.toISOString())}\n길이: ${duration}분\n링크: ${meetLink.trim()}\n이 자리는 신청한 회원이 연 외부 회의입니다. plastic.pe.kr은 책임지지 않습니다.`
    await supabase.from('direct_messages').insert(chosen.map((id) => ({ from_id: userId, to_id: id, body })))
    setMeetLink('')
    setGuests([{ userId: '' }])
    setMessage('참가자에게 회의 안내를 보냈습니다.')
    loadMeetings()
  }
  const cancelMeeting = async (meeting: Meeting) => {
    if (!confirm('이 화상회의를 취소하고 참가자에게 알릴까요?')) return
    const supabase = createClient()
    const { error } = await supabase.from('meetings').update({ status: 'cancelled' }).eq('id', meeting.id)
    if (error) return setMessage(error.message)
    const ids = (meeting.meeting_people || []).map((person) => person.user_id).filter(Boolean) as string[]
    const body = `화상회의가 취소되었습니다.\n프로그램: ${meeting.program_label || ''}\n시간: ${whenText(meeting.starts_at)}\n주최자가 이 자리를 취소했습니다.`
    if (ids.length) await supabase.from('direct_messages').insert(ids.map((id) => ({ from_id: userId, to_id: id, body })))
    setMessage('취소 안내를 보냈습니다.')
    loadMeetings()
  }
  const sendNotice = async () => {
    const body = noticeBody.trim()
    if (!body) return setMessage('공지 내용을 적으세요.')
    const supabase = createClient()
    const ids = people.filter((person) => audience === 'all' || person.member_level === audience).map((person) => person.id)
    if (!ids.length) return setMessage('보낼 회원이 없습니다.')
    const { data, error } = await supabase.from('notices').insert({
      from_id: userId, title: noticeTitle.trim(), body, audience, needs_approval: needYes,
    }).select('id').single()
    if (error || !data) return setMessage(error?.message || '공지를 보내지 못했습니다.')
    const inboxError = await supabase.from('notice_inbox').insert(ids.map((id) => ({ notice_id: data.id, user_id: id, status: 'received' })))
    if (inboxError.error) return setMessage(inboxError.error.message)
    setNoticeTitle('')
    setNoticeBody('')
    setMessage(`${audienceName(audience)} ${ids.length}명에게 각자 공지를 보냈습니다.`)
    loadNotices(userId, true)
  }
  const mark = async (row: Inbox, status: string) => {
    const reply = (draft[row.id] || '').trim()
    const supabase = createClient()
    const { error } = await supabase.from('notice_inbox').update({ status, reply: reply || null, decided_at: new Date().toISOString() }).eq('id', row.id)
    if (error) return setMessage(error.message)
    setMessage(status === 'approved' ? '승인했습니다.' : status === 'rejected' ? '거절했습니다.' : status === 'deleted' ? '지웠습니다.' : '회신했습니다.')
    loadNotices(userId, isAdmin)
  }
  const forward = async (row: Inbox) => {
    const to = forwardTo[row.id]
    if (!to || !row.notices) return setMessage('전달할 회원을 고르세요.')
    const supabase = createClient()
    const { error } = await supabase.from('direct_messages').insert({
      from_id: userId, to_id: to, body: `전달된 공지\n${row.notices.title || ''}\n${row.notices.body}`,
    })
    setMessage(error ? error.message : '그 회원에게 전달했습니다.')
  }
  const resend = async (notice: Sent) => {
    const silent = (notice.notice_inbox || []).filter((row) => (row.status === 'approved' || row.status === 'rejected') && !row.reply)
    if (!silent.length) return setMessage('이유 없이 승인하거나 거절한 회원이 없습니다.')
    const supabase = createClient()
    const { error } = await supabase.from('notice_inbox').update({ status: 'received', reply: null, decided_at: null }).in('id', silent.map((row) => row.id))
    if (error) return setMessage(error.message)
    await supabase.from('direct_messages').insert(silent.map((row) => ({
      from_id: userId, to_id: row.user_id,
      body: `공지를 다시 보냅니다. 승인 또는 거절만 있고 이유가 없습니다. 이유를 적어 주세요.\n${notice.title || ''}\n${notice.body}`,
    })))
    setMessage('이유가 없는 회원에게 다시 보냈습니다.')
    loadNotices(userId, true)
  }

  if (!ready) return <p className="text-center py-10">불러오는 중...</p>
  const student = level === 'student'
  const label = (person: Person) => {
    const rank = person.member_level === 'manager' ? '매니저' : person.member_level === 'staff' ? '스태프' : person.member_level === 'expert' ? '전문가' : person.member_level === 'semi' ? '준전문가' : person.member_level === 'industry' ? '업종 종사자' : person.member_level === 'student' ? '학생' : (person.is_admin ? '운영자' : '')
    const wait = person.approved ? '' : ' · 승인 대기'
    return (person.full_name || person.nickname || '회원') + (rank ? ' · ' + rank : '') + wait
  }
  const who = (id: string) => label(people.find((person) => person.id === id) || { id })
  const preview = meetDate ? `${whenText(new Date(`${meetDate}T${meetHour}:${meetMinute}:00`).toISOString())} · ${duration}분` : '날짜를 고르면 여기에 시각이 보입니다.'
  const visibleInbox = inbox.filter((row) => row.status !== 'deleted')

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold">소통</h1>
      <p className="text-sm">연락처, 메시지, 공지, 화상회의를 하는 자리입니다.</p>
      {message && <p className="text-sm text-[#8a5a32]">{message}</p>}

      <section className="card p-6 space-y-4">
        <div className="flex items-center gap-4">
          {avatar ? <img src={avatar} alt="" className="w-16 h-16 rounded-full object-cover" /> : <div className="w-16 h-16 rounded-full bg-[#f3e7da]" />}
          <label className="text-sm text-[#8a5a32] cursor-pointer">사진 올리기<input type="file" accept="image/*" className="hidden" onChange={(event) => upload(event.target.files?.[0])} /></label>
        </div>
        <label className="block text-sm">이름<input value={fullName} onChange={(event) => setFullName(event.target.value)} className={field} /></label>
        <label className="block text-sm">닉네임<input value={nickname} onChange={(event) => setNickname(event.target.value)} className={field} /></label>
        {student ? (
          <>
            <label className="block text-sm">학교<input value={school} onChange={(event) => setSchool(event.target.value)} className={field} /></label>
            <label className="block text-sm">전공<input value={major} onChange={(event) => setMajor(event.target.value)} className={field} /></label>
          </>
        ) : (
          <>
            <label className="block text-sm">전화번호<input value={phone} onChange={(event) => setPhone(event.target.value)} className={field} /></label>
            <label className="block text-sm">회사<input value={company} onChange={(event) => setCompany(event.target.value)} className={field} /></label>
          </>
        )}
        <label className="block text-sm">주소<input value={address} onChange={(event) => setAddress(event.target.value)} className={field} /></label>
        <label className="block text-sm">이메일<input value={mail} onChange={(event) => setMail(event.target.value)} className={field} /></label>
        <label className="block text-sm">소개<textarea value={bio} onChange={(event) => setBio(event.target.value)} rows={3} className={field} /></label>
        <button type="button" onClick={save} className="btn-primary">저장</button>
      </section>

      <section className="card p-6 space-y-3">
        <h2 className="font-semibold">메시지</h2>
        <div className="rounded-2xl border border-[#eadfD2] bg-[#fffaf3] p-3 space-y-2">
          <p className="text-sm font-medium">도착한 메시지</p>
          {alerts.map((row) => (
            <button type="button" key={row.id} onClick={() => { setTarget(row.from_id); loadNotes(userId, row.from_id) }} className="w-full text-left rounded-xl bg-white border border-[#eadfD2] px-3 py-2">
              <span className="block text-sm font-medium">{label(people.find((person) => person.id === row.from_id) || { id: row.from_id })}</span>
              <span className="block text-sm">{row.body}</span>
              <span className="block text-xs text-[#6d5848]">{new Date(row.created_at).toLocaleString('ko-KR')}</span>
            </button>
          ))}
          {alerts.length === 0 && <p className="text-sm">아직 도착한 메시지가 없습니다. 새 메시지가 오면 바로 여기에 나타납니다.</p>}
          <button type="button" onClick={() => Notification.requestPermission()} className="text-sm text-[#8a5a32]">브라우저 알림 켜기</button>
        </div>
        <select value={target} onChange={(event) => { setTarget(event.target.value); loadNotes(userId, event.target.value) }} className={field}>
          <option value="">대화할 사람</option>
          {people.map((person) => <option key={person.id} value={person.id}>{label(person)}</option>)}
        </select>
        <div className="space-y-2 max-h-80 overflow-auto">
          {notes.map((note) => (
            <p key={note.id} className="text-sm rounded-xl px-3 py-2 whitespace-pre-wrap" style={{ background: note.from_id === userId ? '#f6eee6' : '#fff', border: '1px solid #eadfD2' }}>
              {note.body}
              <span className="block text-xs text-[#6d5848]">{new Date(note.created_at).toLocaleString('ko-KR')}</span>
            </p>
          ))}
        </div>
        <textarea value={text} onChange={(event) => setText(event.target.value)} rows={3} placeholder="메시지를 적으세요" className={field} />
        <button type="button" onClick={send} className="btn-primary">보내기</button>
      </section>

      <section className="card p-6 space-y-4">
        <h2 className="font-semibold">공지</h2>
        {isAdmin && (
          <div className="space-y-3 border-b border-[#f0e6da] pb-4">
            <p className="text-sm">받을 등급을 누르세요. 매니저와 스태프도 여기에 있습니다.</p>
            <div className="space-y-2">
              {audiences.map((item) => {
                const names = people.filter((person) => item.id === 'all' || person.member_level === item.id).map((person) => person.full_name || person.nickname || '회원')
                const on = audience === item.id
                return (
                  <button type="button" key={item.id} onClick={() => setAudience(item.id)} className="w-full text-left rounded-xl px-3 py-2 border" style={on ? { background: '#1f7ed6', color: '#fff', borderColor: '#1f7ed6' } : { background: '#fff', color: '#1d3d66', borderColor: '#a0c6e6' }}>
                    <span className="block font-medium">{item.name}</span>
                    <span className="block text-xs" style={{ color: on ? '#fff' : '#5d7894' }}>{names.length ? names.join(', ') : '이 등급 회원이 없습니다.'}</span>
                  </button>
                )
              })}
            </div>
            <input value={noticeTitle} onChange={(event) => setNoticeTitle(event.target.value)} placeholder="제목" className={field} />
            <textarea value={noticeBody} onChange={(event) => setNoticeBody(event.target.value)} rows={4} placeholder="공지 내용" className={field} />
            <label className="flex gap-2 text-sm"><input type="checkbox" checked={needYes} onChange={(event) => setNeedYes(event.target.checked)} />승인 또는 거절이 필요합니다</label>
            <button type="button" onClick={sendNotice} className="btn-primary">공지 보내기</button>
            {sent.map((notice) => {
              const rows = notice.notice_inbox || []
              const approved = rows.filter((row) => row.status === 'approved')
              const rejected = rows.filter((row) => row.status === 'rejected')
              const silent = rows.filter((row) => (row.status === 'approved' || row.status === 'rejected') && !row.reply)
              return (
                <article key={notice.id} className="text-sm border-t border-[#f0e6da] pt-3">
                  <p className="font-medium">{notice.title || '제목 없음'} · {audienceName(notice.audience)}</p>
                  <p className="whitespace-pre-wrap">{notice.body}</p>
                  <p className="text-xs text-[#6d5848] mt-1">승인 {approved.length} · 거절 {rejected.length} · 아직 {rows.filter((row) => row.status === 'received').length}</p>
                  {approved.map((row) => <p key={row.id} className="text-xs">승인됨 · {who(row.user_id)}{row.reply ? ` · ${row.reply}` : ' · 이유 없음'}</p>)}
                  {rejected.map((row) => <p key={row.id} className="text-xs">거절됨 · {who(row.user_id)}{row.reply ? ` · ${row.reply}` : ' · 이유 없음'}</p>)}
                  {silent.length > 0 && <button type="button" onClick={() => resend(notice)} className="text-sm text-[#8a5a32] mt-1">이유 없는 분에게 다시 보내기</button>}
                </article>
              )
            })}
          </div>
        )}
        {visibleInbox.map((row) => (
          <article key={row.id} className="text-sm space-y-2">
            <p className="text-xs text-[#8a5a32]">{row.notices ? audienceName(row.notices.audience) : ''} · {row.notices ? new Date(row.notices.created_at).toLocaleString('ko-KR') : ''}</p>
            <p className="font-medium">{row.notices?.title}</p>
            <p className="whitespace-pre-wrap">{row.notices?.body}</p>
            <p className="text-xs">{row.status === 'approved' ? '승인함' : row.status === 'rejected' ? '거절함' : row.status === 'replied' ? '회신함' : '확인 전'}</p>
            <textarea value={draft[row.id] || ''} onChange={(event) => setDraft((prev) => ({ ...prev, [row.id]: event.target.value }))} rows={2} placeholder="회신, 승인 또는 거절 이유" className={field} />
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => mark(row, 'replied')} className="text-sm">회신</button>
              {row.notices?.needs_approval && <button type="button" onClick={() => mark(row, 'approved')} className="text-sm">승인</button>}
              {row.notices?.needs_approval && <button type="button" onClick={() => mark(row, 'rejected')} className="text-sm">거절</button>}
              <button type="button" onClick={() => mark(row, 'deleted')} className="text-sm">삭제</button>
            </div>
            <div className="flex gap-2">
              <select value={forwardTo[row.id] || ''} onChange={(event) => setForwardTo((prev) => ({ ...prev, [row.id]: event.target.value }))} className={field}>
                <option value="">전달할 회원</option>
                {people.map((person) => <option key={person.id} value={person.id}>{label(person)}</option>)}
              </select>
              <button type="button" onClick={() => forward(row)} className="text-sm shrink-0">전달</button>
            </div>
          </article>
        ))}
        {visibleInbox.length === 0 && <p className="text-sm">받은 공지가 없습니다.</p>}
      </section>

      <section className="card p-6 space-y-4">
        <h2 className="font-semibold">화상회의</h2>
        <p className="text-sm">프로그램은 각자 계정으로 엽니다. 사용 책임은 신청한 회원에게 있고 plastic.pe.kr은 책임지지 않습니다.</p>
        <select value={programId} onChange={(event) => setProgramId(event.target.value)} className={field}>
          {programs.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <p className="text-xs text-[#6d5848]">{program.hint}</p>
        {programId === 'other' && (
          <div className="grid sm:grid-cols-2 gap-3">
            <input value={otherName} onChange={(event) => setOtherName(event.target.value)} placeholder="프로그램 이름" className={field} />
            <input type="number" min={15} max={180} value={otherMinutes} onChange={(event) => setOtherMinutes(Number(event.target.value))} className={field} />
          </div>
        )}
        <input value={meetLink} onChange={(event) => setMeetLink(event.target.value)} placeholder="https:// 회의 링크" className={field} />
        <div className="grid sm:grid-cols-3 gap-3">
          <input type="date" value={meetDate} onChange={(event) => setMeetDate(event.target.value)} className={field} />
          <select value={meetHour} onChange={(event) => setMeetHour(event.target.value)} className={field}>
            {Array.from({ length: 15 }, (_, index) => String(index + 7).padStart(2, '0')).map((hour) => <option key={hour} value={hour}>{clockLabel(hour)}</option>)}
          </select>
          <select value={meetMinute} onChange={(event) => setMeetMinute(event.target.value)} className={field}>
            {['00', '15', '30', '45'].map((minute) => <option key={minute} value={minute}>{minute}분</option>)}
          </select>
        </div>
        <p className="text-sm">{preview}</p>
        <select value={duration} onChange={(event) => setDuration(Number(event.target.value))} className={field}>
          {durationChoices.map((item) => <option key={item} value={item}>{item}분</option>)}
        </select>
        {guests.map((guest, index) => (
          <select key={index} value={guest.userId} onChange={(event) => setGuests((prev) => prev.map((item, itemIndex) => itemIndex === index ? { userId: event.target.value } : item))} className={field}>
            <option value="">회원 선택</option>
            {people.map((person) => <option key={person.id} value={person.id}>{label(person)}</option>)}
          </select>
        ))}
        <button type="button" onClick={() => setGuests((prev) => [...prev, { userId: '' }])} className="text-sm text-[#8a5a32]">+ 참가자 추가</button>
        <button type="button" onClick={createMeeting} className="btn-primary">안내 보내기</button>
        {meetings.filter((meeting) => meeting.host_id === userId).map((meeting) => (
          <article key={meeting.id} className="text-sm">
            <p className={meeting.status === 'cancelled' ? 'line-through' : ''}>{meeting.program_label} · {whenText(meeting.starts_at)} · {meeting.duration_min}분</p>
            {meeting.status !== 'cancelled' && <button type="button" onClick={() => cancelMeeting(meeting)} className="text-sm text-red-600">취소하고 알리기</button>}
          </article>
        ))}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4">내가 쓴 글</h2>
        {posts.map((post) => (
          <Link key={post.id} href={'/posts/' + post.id} className="block card p-4 mb-2">
            <div className="font-medium">{post.title}</div>
            <div className="text-xs text-[var(--foreground)]/50 mt-1">{new Date(post.created_at).toLocaleDateString('ko-KR')} · 조회 {post.view_count}</div>
          </Link>
        ))}
        {posts.length === 0 && <p className="text-sm">아직 작성한 글이 없습니다.</p>}
      </section>
    </div>
  )
}
