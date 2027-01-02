// Messages from the "Help" button and the public feedback page. They go to the person who makes unemployed, through the
// same inbox as traverse (a sibling project). Only what the person typed is sent, when they press Send: never their
// profile, jobs or applications. Set NEXT_PUBLIC_SUPPORT_URL to send them somewhere else, or to "off" to hide the button.
export const SUPPORT_URL = process.env.NEXT_PUBLIC_SUPPORT_URL || "https://traverse.weltschmerz.app/api/feedback";
export const MAX_MESSAGE = 2000;

export const KINDS = [
  { id: "broken", label: "Something's broken", hint: "What did you press, and what happened?" },
  { id: "fake", label: "A bad job got through", hint: "Which job, and what gave it away?" },
  { id: "stuck", label: "I'm stuck", hint: "What are you trying to do? Which step are you on?" },
  { id: "idea", label: "I wish it did…", hint: "What would make the job hunt easier?" },
] as const;
export type KindId = (typeof KINDS)[number]["id"];

/** Which screen it came from, without the job's id (ids can hold an employer's name). */
export const screen = (path: string) => "/unemployed" + (path.startsWith("/job/") ? (path.endsWith("/interview") ? "/job/interview" : "/job") : path === "/" ? "/today" : path);

export function payload(kind: KindId, message: string, contact: string, path: string) {
  const label = KINDS.find((k) => k.id === kind)!.label;
  return {
    kind: kind === "idea" ? "idea" : "problem",
    message: `[${label}] ${message.trim()}`.slice(0, MAX_MESSAGE),
    contact: contact.trim().slice(0, 200),
    page: screen(path),
  };
}

export async function sendSupport(body: ReturnType<typeof payload>): Promise<{ ok: boolean; error: string }> {
  const r = await fetch(SUPPORT_URL, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "omit",
  }).catch(() => null);
  if (r?.ok) return { ok: true, error: "" };
  const d = r ? ((await r.json().catch(() => ({}))) as { message?: string }) : {};
  return { ok: false, error: d.message || "That didn't send. Your message is still here: try again, or copy it into a GitHub issue." };
}
