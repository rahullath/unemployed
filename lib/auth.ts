// One person per copy: the password is APP_PASSWORD, set when the site is deployed.
export const COOKIE = "session";

export async function sessionToken(password: string): Promise<string> {
  // CRON_SECRET is random per site, so the cookie can't be worked out from the password alone,
  // and changing either one signs every device out.
  const data = new TextEncoder().encode(`${password}:${process.env.CRON_SECRET || ""}:unemployed-session-v2`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function isValidSession(cookie: string | undefined): Promise<boolean> {
  const pw = process.env.APP_PASSWORD;
  if (!pw || !cookie) return false;
  const want = await sessionToken(pw);
  if (cookie.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= cookie.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}
