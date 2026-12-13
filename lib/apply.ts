// Saves what the assistant hands back: application statuses, CVs and letters, jobs from alert emails, profile changes.
// Used by the paste box on the Today page and by the AI connection (app/api/mcp), so both behave the same.
import { sql, setSetting, getProfile } from "./db.ts";
import { parseProfile, mergeAdditions } from "./profile.ts";
import { matchJob, type Envelope } from "./envelope.ts";
import { storeJobs } from "./daily.ts";

export type ApplyResult = { ok: boolean; lines: string[]; problems: string[] };

const plural = (n: number, one: string, many: string) => (n > 0 ? `${n} ${n === 1 ? one : many}` : "");
const s = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export async function applyEnvelope(e: Envelope): Promise<ApplyResult> {
  const lines: string[] = [];
  const problems = [...e.problems];

  if (e.add_jobs.length) {
    const r = await storeJobs(e.add_jobs, await getProfile());
    const dup = e.add_jobs.length - r.new;
    lines.push(
      `${s(r.new, "job")} added from your job alerts` +
        (r.kept < e.add_jobs.length ? ` (${e.add_jobs.length - r.kept} filtered out)` : "") +
        (dup ? `, ${dup} already known` : ""),
    );
  }

  const tracked = (await sql`select id, company, title, status from jobs where excluded is null or status <> 'new'`) as unknown as
    { id: string; company: string; title: string; status: string }[];
  let updated = 0, added = 0;
  const unmatched: string[] = [];
  for (const u of e.applications) {
    const j = matchJob(u, tracked);
    const date = u.date || new Date().toISOString().slice(0, 10);
    const note = u.note ? `${date} ${u.status}: ${u.note}` : "";
    if (j) {
      await sql`update jobs set status = ${u.status}, updated_at = now(),
                applied_on = coalesce(applied_on, ${u.status === "applied" ? date : null}::date, ${date}::date),
                notes = case when ${note} = '' then notes else ${note} || E'\n' || notes end
                where id = ${j.id}`;
      updated++;
    } else if (u.company && u.title) {
      // Applied somewhere the site never saw (an email, an agency): track it anyway.
      const id = "self:" + (u.company + "|" + u.title).toLowerCase().replace(/[^a-z0-9|]+/g, "-").slice(0, 80);
      await sql`insert into jobs (id, source, title, company, url, status, applied_on, notes, role)
                values (${id}, 'self', ${u.title}, ${u.company}, '', ${u.status}, ${date}, ${note}, null)
                on conflict do nothing`;
      await sql`update jobs set status = ${u.status}, updated_at = now() where id = ${id}`;
      added++;
    } else unmatched.push(`${u.company || "?"} / ${u.title || "?"}`);
  }
  if (updated) lines.push(`${s(updated, "application")} updated`);
  if (added) lines.push(`${s(added, "application")} added from your email`);
  if (unmatched.length) problems.push(`Couldn't place: ${unmatched.join(", ")}`);

  let docs = 0;
  for (const d of e.jobs) {
    const res = await sql`update jobs set cv_md = ${d.cv}, letter_md = ${d.letter},
               notes = case when ${d.answers} = '' then notes else ${d.answers} end,
               status = case when status = 'new' then 'saved' else status end, updated_at = now()
               where id = ${d.id} returning id`;
    if (res.length) docs++;
    else problems.push(`No job with id ${d.id}, so its CV wasn't saved. Check the id in the brief.`);
  }
  if (docs) lines.push(`${docs} CV${docs === 1 ? "" : "s"} and letter${docs === 1 ? "" : "s"} ready to apply with`);

  const changed = Object.keys(e.profile_changes);
  if (changed.length || e.add_stories.length || e.add_familiar_with.length) {
    const cur = await getProfile();
    const { profile } = parseProfile({ ...cur, ...e.profile_changes });
    const merged = mergeAdditions(profile, e.add_stories, e.add_familiar_with);
    await setSetting("profile", merged);
    const what = [
      changed.length ? `changed ${changed.join(", ").replace(/_/g, " ")}` : "",
      plural(merged.stories.length - cur.stories.length, "new story", "new stories"),
      plural(merged.familiar_with.length - cur.familiar_with.length, "new tool", "new tools"),
    ].filter(Boolean);
    if (what.length) lines.push(`Profile: ${what.join(", ")}`);
  }
  if (e.gmail_checked_until) await setSetting("gmail_checked_until", e.gmail_checked_until);
  if (e.review_done) {
    await setSetting("last_review", new Date().toISOString().slice(0, 10));
    lines.push("Review saved");
  }
  return { ok: lines.length > 0, lines, problems };
}
