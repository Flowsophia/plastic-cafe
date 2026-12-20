import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const forwarded = request.headers.get('x-forwarded-for') || ''
  const ip = forwarded.split(',')[0].trim() || request.headers.get('x-real-ip') || ''
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NextResponse.json({ ok: false })
  const supabase = createClient(url, key)
  await supabase.from('site_visits').insert({
    ip: ip.slice(0, 64),
    country_header: request.headers.get('x-vercel-ip-country') || '',
    city: decodeURIComponent(request.headers.get('x-vercel-ip-city') || ''),
    referrer: String(body.referrer || request.headers.get('referer') || '').slice(0, 300),
    path: String(body.path || '/').slice(0, 120),
    timezone: String(body.timezone || '').slice(0, 80),
    language: String(body.language || '').slice(0, 40),
  })
  return NextResponse.json({ ok: true })
}
