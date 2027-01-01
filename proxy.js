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

async function readSession(token) {
  if (!token) return null;
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return payload || {};
  } catch {
    return null;
  }
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await readSession(token);
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!session) {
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

  // Teacher pages are for teacher accounts only (guests are students).
  if (
    (pathname === "/teacher" || pathname.startsWith("/teacher/")) &&
    session.role !== "teacher"
  ) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Guests keep access to the start page so they can log in and merge
  // their progress into an existing account.
  if (pathname === "/" && session.guest !== true) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|images|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)",
  ],
};
