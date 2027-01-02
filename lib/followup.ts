// Silence, made visible. An application with no answer three weeks after it was sent (or after the advert closed, if
// that's later) counts as "no reply". It's worked out from the dates each time, so it's never stale and never needs a job
// to run: the moment an answer is saved, it stops being silent.
export const QUIET_DAYS = 21;

export type Sent = { status: string; applied_on?: string | Date | null; closes?: string | Date | null };
const time = (d: string | Date | null | undefined) => (d ? new Date(d).getTime() : NaN);

/** Whole days since an answer could fairly be expected to start coming. 0 if it isn't waiting. */
export function daysQuiet(j: Sent, today = new Date()): number {
  const sent = time(j.applied_on);
  if (j.status !== "applied" || Number.isNaN(sent)) return 0;
  const closes = time(j.closes);
  const from = Number.isNaN(closes) ? sent : Math.max(sent, closes);
  return Math.max(0, Math.floor((today.getTime() - from) / 86_400_000));
}
export const noReply = (j: Sent, today = new Date()) => daysQuiet(j, today) >= QUIET_DAYS;

/** A short, polite nudge. No AI needed, and nothing in it that could be untrue. */
export function followUp(name: string, j: { title: string; company: string; applied_on?: string | Date | null }) {
  const on = j.applied_on ? ` on ${new Date(j.applied_on).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}` : "";
  return {
    subject: `${j.title} application${name ? `: ${name}` : ""}`,
    body: `Hello,

I applied for the ${j.title} role at ${j.company || "your organisation"}${on} and wanted to check where things are. I'm still interested.

If the role has been filled, no problem at all. A quick note either way would be a real help.

Thank you,
${name || "[your name]"}`,
  };
}

export type Tally = { sent: number; waiting: number; no: number; interviews: number };
/** Counts for the card people can share. Numbers only: no employers, no job titles. */
export function tally(jobs: Sent[], days: number | null, today = new Date()): Tally {
  const since = days === null ? -Infinity : today.getTime() - days * 86_400_000;
  const rows = jobs.filter((j) => ["applied", "interview", "offer", "rejected"].includes(j.status) && (days === null || time(j.applied_on) > since));
  const n = (...s: string[]) => rows.filter((j) => s.includes(j.status)).length;
  return { sent: rows.length, waiting: n("applied"), no: n("rejected"), interviews: n("interview", "offer") };
}
