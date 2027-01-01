import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "eduquest_session";
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/games",
  "/play",
  "/leaderboard",
  "/progress",
  "/settings",
  "/teacher",
];

async function hasValidSession(token) {
  if (!token) return false;
  const secret = process.env.SESSION_SECRET;
  if (!secret) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secret));
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const valid = await hasValidSession(token);
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!valid) {
    if (isProtected) {
      const response = NextResponse.redirect(new URL("/", request.url));
      if (token) response.cookies.delete(SESSION_COOKIE);
      return response;
    }
    if (token && pathname === "/") {
      const response = NextResponse.next();
      response.cookies.delete(SESSION_COOKIE);
      return response;
    }
    return NextResponse.next();
  }

  if (pathname === "/") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|images|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)",
  ],
};
