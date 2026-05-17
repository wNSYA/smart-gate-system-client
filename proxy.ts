import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const authRoutes = ['/login', '/register', '/forgot-password'];
const DEFAULT_LOGIN_REDIRECT = '/dashboard';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('token')?.value;
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

  // 1. If there is NO token at all
  if (!token) {
    if (isAuthRoute) return NextResponse.next();
    
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 2. If there IS a token, we must verify it cryptographically
  try {
    // Convert your secret string to the format 'jose' requires
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    
    // This will throw an error if the token is fake, tampered with, or expired
    await jwtVerify(token, secret);

    // If we reach this line, the token is 100% legitimate!
    if (isAuthRoute) {
      return NextResponse.redirect(new URL(DEFAULT_LOGIN_REDIRECT, request.url));
    }
    
    return NextResponse.next();

  } catch (error) {
    // The token is FAKE or EXPIRED!
    // Delete the fake cookie and kick them back to login
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('token');
    return response;
  }
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)'],
};