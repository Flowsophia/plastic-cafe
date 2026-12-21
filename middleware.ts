import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NextResponse.next()
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim()
  if (!ip) return NextResponse.next()
  const checked = await fetch(url + '/rest/v1/rpc/is_blocked', {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_email: '', p_phone: '', p_ip: ip }),
  }).then((response) => response.json()).catch(() => false)
  if (checked === true) return NextResponse.redirect(new URL('/blocked', request.url))
  return NextResponse.next()
}

export const config = { matcher: ['/((?!_next|favicon|blocked).*)'] }
