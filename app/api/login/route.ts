import { NextResponse } from "next/server";
import { COOKIE, sessionToken } from "@/lib/auth";

export async function POST(req: Request) {
  const form = await req.formData();
  const pw = String(form.get("password") || "");
  const want = process.env.APP_PASSWORD;
  if (!want || !(await same(pw, want))) {
    await new Promise((r) => setTimeout(r, 1000)); // slows down guessing
    return NextResponse.redirect(new URL("/login?wrong=1", req.url), 303);
  }
  const res = NextResponse.redirect(new URL("/", req.url), 303);
  res.cookies.set(COOKIE, await sessionToken(want), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 90,
  });
  return res;
}

/** Compare without leaking how many characters matched. */
async function same(a: string, b: string) {
  const [x, y] = await Promise.all([sessionToken(a), sessionToken(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
