import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth/jwt";

const PUBLIC_PATHS = ["/login", "/api/auth/login", "/api/seed"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(path + "/"))) {
    return NextResponse.next();
  }

  const token = request.cookies.get("nika_session")?.value;
  if (!token) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const payload = await verifyToken(token);
  // New sessions always carry activeUnitId (string for unit-linked accounts, null for unitless accounts).
  if (!payload || !Object.prototype.hasOwnProperty.call(payload, "activeUnitId")) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "نشست معتبر نیست؛ دوباره وارد شوید" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|fonts|assets).*)"],
};
