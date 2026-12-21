import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const { email, code, userId } = await request.json()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ error: '인증 설정이 없습니다.' }, { status: 500 })
  const admin = createClient(url, key)
  const used = await admin.rpc('use_signup_code', { p_email: email, p_code: code })
  if (used.error) return NextResponse.json({ error: used.error.message }, { status: 400 })
  const user = await admin.auth.admin.getUserById(userId)
  if (user.error || user.data.user?.email?.toLowerCase() !== String(email).trim().toLowerCase()) {
    return NextResponse.json({ error: '가입 계정을 확인하지 못했습니다.' }, { status: 400 })
  }
  const confirmed = await admin.auth.admin.updateUserById(userId, { email_confirm: true })
  if (confirmed.error) return NextResponse.json({ error: confirmed.error.message }, { status: 400 })
  await admin.from('profiles').update({ email_confirmed_at: new Date().toISOString() }).eq('id', userId)
  return NextResponse.json({ ok: true })
}
