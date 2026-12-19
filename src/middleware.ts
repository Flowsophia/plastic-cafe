import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const locked = ['/posts', '/news', '/papers', '/calc', '/experts', '/notifications', '/profile', '/admin']

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return response

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  const { data } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname
  const blocked = locked.some((item) => path === item || path.startsWith(item + '/'))
  if (!data.user && blocked) {
    const login = request.nextUrl.clone()
    login.pathname = '/login'
    login.search = ''
    return NextResponse.redirect(login)
  }
  return response
}

export const config = {
  matcher: ['/posts/:path*', '/news/:path*', '/papers/:path*', '/calc/:path*', '/experts/:path*', '/notifications/:path*', '/profile/:path*', '/admin/:path*'],
}
