'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Person = { id: string; full_name?: string | null; nickname?: string | null; is_admin?: boolean | null; avatar_url?: string | null }
type Note = { id: string; from_id: string; to_id: string; body: string; created_at: string }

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
  const field = 'w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-white'

  const loadNotes = async (mine: string, other: string) => {
    if (!other) return setNotes([])
    const supabase = createClient()
    const { data } = await supabase.from('direct_messages').select('*').or(`and(from_id.eq.${mine},to_id.eq.${other}),and(from_id.eq.${other},to_id.eq.${mine})`).order('created_at', { ascending: true })
    setNotes((data || []) as Note[])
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

  if (!ready) return <p className="text-center py-10">불러오는 중...</p>
  const student = level === 'student'
  const label = (person: Person) => (person.is_admin ? '관리자 · ' : '') + (person.full_name || person.nickname || '회원')

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold">소통</h1>
      <p className="text-sm">내 연락처를 고치고, 관리자와 다른 회원에게 메시지를 보내는 자리입니다.</p>
      {message && <p className="text-sm text-[#8a5a32]">{message}</p>}

      <section className="card p-6 space-y-4">
        <div className="flex items-center gap-4">
          {avatar ? <img src={avatar} alt="" className="w-16 h-16 rounded-full object-cover" /> : <div className="w-16 h-16 rounded-full bg-[#f3e7da]" />}
          <label className="text-sm text-[#8a5a32] cursor-pointer">
            사진 올리기
            <input type="file" accept="image/*" className="hidden" onChange={(event) => upload(event.target.files?.[0])} />
          </label>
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
