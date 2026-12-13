// One person per copy: the password is APP_PASSWORD, set when the site is deployed.
export const COOKIE = "session";

export async function sessionToken(password: string): Promise<string> {
  const data = new TextEncoder().encode(password + ":unemployed-session-v1");
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function isValidSession(cookie: string | undefined): Promise<boolean> {
  const pw = process.env.APP_PASSWORD;
  if (!pw || !cookie) return false;
  return cookie === (await sessionToken(pw));
}
