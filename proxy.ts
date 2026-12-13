import { type NextRequest, NextResponse } from "next/server";
import { COOKIE, isValidSession } from "@/lib/auth";

// Everything is private except the sign-in page, the daily job (checks CRON_SECRET) and the brief (checks its own long token).
const PUBLIC = ["/login", "/api/login", "/api/cron", "/brief"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(p + "/"))) return NextResponse.next();
  if (await isValidSession(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next/|favicon.ico|icon.svg).*)"] };
