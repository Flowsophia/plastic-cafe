'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Person = { id: string; full_name?: string | null; nickname?: string | null; is_admin?: boolean | null; avatar_url?: string | null }
type Note = { id: string; from_id: string; to_id: string; body: string; created_at: string }
type Guest = { userId: string }
type Meeting = { id: string; host_id: string; program_label: string | null; link: string | null; starts_at: string; duration_min: number; status: string | null; meeting_people?: { user_id: string | null; display_name: string | null }[] }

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
  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white'
  const program = programs.find((item) => item.id === programId) || programs[0]
  const maxMinutes = programId === 'other' ? Math.min(180, Math.max(15, otherMinutes || 40)) : program.minutes
  const durationChoices = steps.filter((item) => item <= maxMinutes)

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
      const members = await supabase.from('profiles').select('id, full_name, nickname, is_admin, avatar_url').neq('id', user.id).order('is_admin', { ascending: false })
      const list = (members.data || []) as Person[]
      setPeople(list)
      const admin = list.find((person) => person.is_admin)
      if (admin) { setTarget(admin.id); loadNotes(user.id, admin.id) }
      await loadMeetings()
      setReady(true)
    })
  }, [router])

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
    const chosen = guests.map((guest) => guest.userId).filter(Boolean)
    const unique = Array.from(new Set(chosen))
    if (!meetDate || !meetLink.trim() || unique.length === 0) return setMessage('날짜, 회의 링크, 참가자를 넣으세요.')
    if (duration > maxMinutes) return setMessage('선택한 프로그램의 무료 시간보다 깁니다.')
    const label = programId === 'other' ? (otherName.trim() || '기타 프로그램') : program.name
    const starts = new Date(`${meetDate}T${meetHour}:${meetMinute}:00`)
    const supabase = createClient()
    const { data, error } = await supabase.from('meetings').insert({
      host_id: userId, program: programId, program_label: label, link: meetLink.trim(),
      starts_at: starts.toISOString(), duration_min: duration, status: 'planned',
    }).select('id').single()
    if (error || !data) return setMessage(error?.message || '회의를 만들지 못했습니다.')
    const rows = unique.map((id) => ({ meeting_id: data.id, user_id: id, display_name: people.find((person) => person.id === id)?.full_name || people.find((person) => person.id === id)?.nickname || '회원' }))
    const peopleError = await supabase.from('meeting_people').insert(rows)
    if (peopleError.error) return setMessage(peopleError.error.message)
    const body = `화상회의 안내\n프로그램: ${label}\n시간: ${whenText(starts.toISOString())}\n길이: ${duration}분\n링크: ${meetLink.trim()}\n이 자리는 신청한 회원이 연 외부 회의입니다. 계정, 무료 시간, 화면 공유의 책임은 신청한 회원에게 있고 plastic.pe.kr은 책임지지 않습니다.`
    await supabase.from('direct_messages').insert(unique.map((id) => ({ from_id: userId, to_id: id, body })))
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

  if (!ready) return <p className="text-center py-10">불러오는 중...</p>
  const student = level === 'student'
  const label = (person: Person) => (person.is_admin ? '관리자 · ' : '') + (person.full_name || person.nickname || '회원')
  const preview = meetDate ? `${whenText(new Date(`${meetDate}T${meetHour}:${meetMinute}:00`).toISOString())} · ${duration}분` : '날짜를 고르면 여기에 시각이 보입니다.'

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold">소통</h1>
      <p className="text-sm">내 연락처를 고치고, 메시지를 보내고, 화상회의를 알리는 자리입니다.</p>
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
        <p className="text-xs text-[#6d5848]">여기에 적는 이메일은 연락용입니다. 로그인 계정은 바뀌지 않습니다.</p>
        <label className="block text-sm">소개<textarea value={bio} onChange={(event) => setBio(event.target.value)} rows={3} className={field} /></label>
        <button type="button" onClick={save} className="btn-primary">저장</button>
      </section>

      <section className="card p-6 space-y-3">
        <h2 className="font-semibold">메시지</h2>
        <select value={target} onChange={(event) => { setTarget(event.target.value); loadNotes(userId, event.target.value) }} className={field}>
          <option value="">대화할 사람</option>
          {people.map((person) => <option key={person.id} value={person.id}>{label(person)}</option>)}
        </select>
        <div className="space-y-2 max-h-80 overflow-auto">
          {notes.map((note) => (
            <p key={note.id} className="text-sm rounded-xl px-3 py-2" style={{ background: note.from_id === userId ? '#f6eee6' : '#fff', border: '1px solid #eadfD2' }}>
              {note.body}
              <span className="block text-xs text-[#6d5848]">{new Date(note.created_at).toLocaleString('ko-KR')}</span>
            </p>
          ))}
          {target && notes.length === 0 && <p className="text-sm">아직 메시지가 없습니다.</p>}
        </div>
        <textarea value={text} onChange={(event) => setText(event.target.value)} rows={3} placeholder="메시지를 적으세요" className={field} />
        <button type="button" onClick={send} className="btn-primary">보내기</button>
      </section>

      <section className="card p-6 space-y-4">
        <h2 className="font-semibold">화상회의</h2>
        <p className="text-sm">프로그램은 각자 계정으로 엽니다. 이 사이트는 시간과 링크를 전달할 뿐입니다. 앞으로 생기는 서비스도 같습니다. 사용 책임은 신청한 회원에게 있고 plastic.pe.kr은 책임지지 않습니다.</p>
        <label className="block text-sm">프로그램
          <select value={programId} onChange={(event) => { setProgramId(event.target.value); const next = programs.find((item) => item.id === event.target.value); setDuration(Math.min(duration, next?.id === 'other' ? otherMinutes : next?.minutes || 40)) }} className={field}>
            {programs.map((item) => <option key={item.id} value={item.id}>{item.name} · 무료 {item.id === 'other' ? '직접 확인' : item.minutes + '분'}</option>)}
          </select>
        </label>
        <p className="text-xs text-[#6d5848]">{program.hint} 2026년 12월에 널리 알려진 무료 시간이며, 회사가 바꾸면 지키는 일은 신청한 회원의 몫입니다.</p>
        {programId === 'other' && (
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-sm">프로그램 이름<input value={otherName} onChange={(event) => setOtherName(event.target.value)} className={field} /></label>
            <label className="block text-sm">무료 시간(분)<input type="number" min={15} max={180} value={otherMinutes} onChange={(event) => setOtherMinutes(Number(event.target.value))} className={field} /></label>
          </div>
        )}
        <label className="block text-sm">회의 링크<input value={meetLink} onChange={(event) => setMeetLink(event.target.value)} className={field} placeholder="https:// 로 시작하는 초대 주소" /></label>
        <div className="grid sm:grid-cols-3 gap-3">
          <label className="block text-sm">날짜<input type="date" value={meetDate} onChange={(event) => setMeetDate(event.target.value)} className={field} /></label>
          <label className="block text-sm">시
            <select value={meetHour} onChange={(event) => setMeetHour(event.target.value)} className={field}>
              {Array.from({ length: 15 }, (_, index) => String(index + 7).padStart(2, '0')).map((hour) => <option key={hour} value={hour}>{clockLabel(hour)}</option>)}
            </select>
          </label>
          <label className="block text-sm">분
            <select value={meetMinute} onChange={(event) => setMeetMinute(event.target.value)} className={field}>
              {['00', '15', '30', '45'].map((minute) => <option key={minute} value={minute}>{minute}분</option>)}
            </select>
          </label>
        </div>
        <p className="text-sm">{preview}</p>
        <label className="block text-sm">길이
          <select value={duration} onChange={(event) => setDuration(Number(event.target.value))} className={field}>
            {durationChoices.map((item) => <option key={item} value={item}>{item}분</option>)}
          </select>
        </label>
        <div className="space-y-2">
          <p className="text-sm">참가자</p>
          {guests.map((guest, index) => (
            <select key={index} value={guest.userId} onChange={(event) => setGuests((prev) => prev.map((item, itemIndex) => itemIndex === index ? { userId: event.target.value } : item))} className={field}>
              <option value="">회원 선택</option>
              {people.map((person) => <option key={person.id} value={person.id}>{label(person)}</option>)}
            </select>
          ))}
          <button type="button" onClick={() => setGuests((prev) => [...prev, { userId: '' }])} className="text-sm text-[#8a5a32]">+ 참가자 추가</button>
        </div>
        <button type="button" onClick={createMeeting} className="btn-primary">안내 보내기</button>
        <div className="space-y-3 border-t border-[#f0e6da] pt-4">
          {meetings.filter((meeting) => meeting.host_id === userId).map((meeting) => (
            <article key={meeting.id} className="text-sm">
              <p className={meeting.status === 'cancelled' ? 'line-through opacity-60' : ''}>{meeting.program_label} · {whenText(meeting.starts_at)} · {meeting.duration_min}분</p>
              <p className="text-xs text-[#6d5848]">{(meeting.meeting_people || []).map((person) => person.display_name).filter(Boolean).join(', ')}</p>
              {meeting.status !== 'cancelled' && <button type="button" onClick={() => cancelMeeting(meeting)} className="text-sm text-red-600 mt-1">취소하고 알리기</button>}
            </article>
          ))}
          {meetings.filter((meeting) => meeting.host_id === userId).length === 0 && <p className="text-sm">아직 잡은 회의가 없습니다.</p>}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4">내가 쓴 글</h2>
        <div className="space-y-2">
          {posts.map((post) => (
            <Link key={post.id} href={'/posts/' + post.id} className="block card p-4">
              <div className="font-medium">{post.title}</div>
              <div className="text-xs text-[var(--foreground)]/50 mt-1">{new Date(post.created_at).toLocaleDateString('ko-KR')} · 조회 {post.view_count} · ♥ {post.like_count}</div>
            </Link>
          ))}
          {posts.length === 0 && <p className="text-sm">아직 작성한 글이 없습니다.</p>}
        </div>
      </section>
    </div>
  )
}
