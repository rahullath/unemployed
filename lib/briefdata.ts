// Loads what the daily brief needs from the database.
import { sql, getSetting, setSetting, getProfile } from "./db.ts";
import { EMPTY_PROFILE, type Profile } from "./profile.ts";
import { buildBrief, type BriefJob } from "./brief.ts";
import type { Report } from "./daily.ts";

export const TODAY_SQL_LIMIT = 10;

export async function todaysJobs(limit = TODAY_SQL_LIMIT) {
  return (await sql`
    select * from jobs where excluded is null and status = 'new'
      and (closes is null or closes >= current_date)
    order by found_on desc, score desc limit ${limit}`) as unknown as BriefJob[];
}

export async function briefToken(): Promise<string> {
  let t = await getSetting<string>("brief_token", "");
  if (!t) {
    t = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "").slice(0, 8);
    await setSetting("brief_token", t);
  }
  return t;
}

export async function loadBrief(): Promise<string> {
  const profile = await getProfile();
  const gmail = await getSetting<string | null>("gmail_checked_until", null);
  const review = await getSetting<string | null>("last_review", null);
  const run = await getSetting<Report | null>("last_run", null);
  const today = await todaysJobs();
  const ids = today.map((j) => j.id);
  const more = (await sql`
    select * from jobs where excluded is null and status in ('new','saved')
      and (closes is null or closes >= current_date) and not (id = any(${ids}))
    order by score desc limit 10`) as unknown as BriefJob[];
  const tracker = (await sql`
    select * from jobs where status in ('applied','interview','offer','rejected')
       or (status = 'closed' and applied_on is not null)
    order by applied_on desc nulls last limit 60`) as unknown as BriefJob[];
  const appliedSinceReview = tracker.filter((j) => j.applied_on && (!review || new Date(j.applied_on) > new Date(review))).length;
  const lastRunNote = run
    ? `${run.started.slice(0, 10)}: ${run.found} found, ${run.kept} kept` +
      Object.entries(run.per_source).filter(([, v]) => v.error).map(([k, v]) => `; ${k} ${v.error}`).join("")
    : "not run yet";
  return buildBrief({ profile, today, more, tracker, state: { gmailCheckedUntil: gmail, lastReview: review, appliedSinceReview, lastRunNote } });
}
