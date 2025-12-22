import { NextResponse } from 'next/server';

export function middleware(req) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/login')) return NextResponse.next();

  const loggedIn = req.cookies.get('loggedIn')?.value;
  if (loggedIn !== 'true') {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/sales/:path*', '/workorder/:path*', '/workorderrouting/:path*'],
};
