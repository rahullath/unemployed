import { type NextRequest, NextResponse } from "next/server";
import { COOKIE, isValidSession } from "@/lib/auth";

// Everything is private except the sign-in page, the daily job (checks CRON_SECRET), the brief and the AI connection
// (each checks its own long token), and the home-screen icon and manifest.
const PUBLIC = ["/login", "/api/login", "/api/cron", "/api/mcp", "/brief", "/manifest.webmanifest", "/icon", "/apple-icon"];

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

export const config = { matcher: ["/((?!_next/|favicon.ico|icon|apple-icon|manifest.webmanifest).*)"] };
