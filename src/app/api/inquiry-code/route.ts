import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const { email, phone } = await request.json()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  const resend = process.env.RESEND_API_KEY
  if (!url || !key || !resend) {
    return NextResponse.json({ error: '인증 메일 설정이 아직 없습니다. Vercel 환경 변수를 확인하세요.' }, { status: 500 })
  }
  const code = String(Math.floor(100000 + Math.random() * 900000))
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim()
  const admin = createClient(url, key)
  const saved = await admin.rpc('save_inquiry_code', { p_email: email, p_phone: phone, p_code: code, p_ip: ip })
  if (saved.error) return NextResponse.json({ error: saved.error.message }, { status: 400 })
  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resend}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Plastic Cafe <notice@plastic.pe.kr>',
      to: [email],
      subject: 'Plastic Cafe 문의 인증번호',
      text: `인증번호는 ${code} 입니다. 10분 안에 입력하세요. 전화번호 끝 4자리도 함께 확인합니다.`,
    }),
  })
  if (!sent.ok) return NextResponse.json({ error: '인증 메일을 보내지 못했습니다.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
