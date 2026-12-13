// The morning run: search every board for every target role, drop the junk, score the rest, pick the best 10.
import { hasDb, sql, getSetting, setSetting, getProfile } from "./db.ts";
import { EMPTY_PROFILE, type Profile } from "./profile.ts";
import { exclusion, score, salaryRange, roleMatch, type Job } from "./rules.ts";
import { SOURCES, type Keys, type Raw } from "./sources.ts";
import { locate, miles, townFor } from "./geo.ts";
import { sendMorningEmail } from "./email.ts";

export const PICK = 10;
export type Report = {
  started: string;
  per_source: Record<string, { found: number; error?: string }>;
  found: number;
  new: number;
  kept: number;
  excluded: Record<string, number>;
  picked: number;
  email: string;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function collect(profile: Profile, keys: Keys) {
  const town = await townFor(profile.home_postcode);
  const per: Report["per_source"] = {};
  const all = new Map<string, Raw>();
  // Each role's name plus its other names, so "reporting analyst" adverts are found too. Capped to stay polite.
  const keywords = [...new Set(profile.target_roles.flatMap((r) => [r.name, ...r.keywords]).map((k) => k.toLowerCase()))].slice(0, 8);
  for (const [name, fn] of Object.entries(SOURCES)) {
    per[name] = { found: 0 };
    if ((name === "adzuna" && !keys.adzuna_key) || (name === "reed" && !keys.reed_key)) {
      per[name].error = "skipped: no key";
      continue;
    }
    for (const keyword of keywords) {
      try {
        const rows = await fn({ keyword, postcode: profile.home_postcode, town, miles: profile.max_distance_miles, keys });
        for (const r of rows) if (r.title && r.url && !all.has(r.id)) all.set(r.id, r);
        per[name].found += rows.length;
      } catch (e) {
        const msg = (e as Error).message;
        if (/429/.test(msg)) {
          per[name].error = "busy (asked us to slow down); tries again tomorrow";
          break;
        }
        per[name].error = /timeout|abort/i.test(msg) ? "didn't answer in time" : msg;
      }
      if (name === "linkedin") await sleep(1500);
    }
  }
  return { jobs: [...all.values()], per_source: per };
}

export async function judge(raw: Raw[], profile: Profile, today = new Date()) {
  const home = profile.home_postcode ? await locate(profile.home_postcode) : null;
  const out: (Job & { score: number; reasons: string[]; excluded: string | null })[] = [];
  for (const r of raw) {
    let distance: number | null = null;
    if (home && !r.remote) {
      const p = r.lat && r.lon ? { lat: r.lat, lon: r.lon } : await locate(r.location, home);
      if (p) distance = Math.round(miles(home, p) * 10) / 10;
    }
    const job: Job = { ...r, distance_miles: distance };
    const excluded = exclusion(job, profile, today);
    const s = excluded ? { score: 0, reasons: [] } : score(job, profile, today);
    out.push({ ...job, ...s, excluded });
  }
  return out;
}

export async function runDaily({ send = true } = {}): Promise<Report> {
  if (!hasDb) throw new Error("No database is connected to this site yet.");
  const profile = await getProfile();
  const keys = await getSetting<Keys>("keys", {});
  if (!profile.target_roles.length) throw new Error("Add your profile first (Profile page).");
  const report: Report = {
    started: new Date().toISOString(), per_source: {}, found: 0, new: 0, kept: 0, excluded: {}, picked: 0, email: "not sent",
  };
  const { jobs, per_source } = await collect(profile, keys);
  report.per_source = per_source;
  report.found = jobs.length;
  const stored = await storeJobs(jobs, profile);
  report.kept = stored.kept;
  report.new = stored.new;
  report.excluded = stored.excluded;
  // Pick: today's best that haven't been sent before.
  const picks = await sql`
    select * from jobs
    where excluded is null and status = 'new' and emailed_on is null
      and (closes is null or closes >= current_date) and found_on >= current_date - 14
    order by score desc, posted desc nulls last limit ${PICK}`;
  report.picked = picks.length;
  if (send && picks.length) {
    report.email = await sendMorningEmail(picks as never, profile, keys as never);
    if (report.email === "sent") await sql`update jobs set emailed_on = current_date where id in ${sql(picks.map((p) => p.id))}`;
  }
  await sql`insert into runs (report) values (${sql.json(report as never)})`;
  await setSetting("last_run", report);
  await recordHealth(report);
  return report;
}

/** Score and save jobs from any source (the boards, job-alert emails, or ones the person found). */
export async function storeJobs(raw: Raw[], profile: Profile) {
  const judged = await judge(raw, profile);
  const out = { new: 0, kept: 0, excluded: {} as Record<string, number>, ids: [] as string[], dropped: [] as string[] };
  for (const j of judged) {
    if (j.excluded) {
      const k = j.excluded.replace(/\d+ miles away/, "too far").replace(/"[^"]*"/, "").trim();
      out.excluded[k] = (out.excluded[k] || 0) + 1;
      out.dropped.push(`${j.title} (${j.excluded})`);
    } else out.kept++;
    const [lo] = salaryRange(j.salary_text);
    const res = await sql`
      insert into jobs ${sql({
        id: j.id, source: j.source, title: j.title, company: j.company, location: j.location, url: j.url,
        salary_text: j.salary_text, salary_min: lo, posted: j.posted, closes: j.closes, description: j.description,
        distance_miles: j.distance_miles, score: j.score, reasons: sql.json(j.reasons) as never, excluded: j.excluded,
        role: roleMatch(j.title, profile).role,
      })}
      on conflict do nothing returning id`;
    out.new += res.length;
    if (res.length) out.ids.push(j.id);
  }
  return out;
}

export type Health = Record<string, { last_ok: string | null; fails: number; last_error: string | null; skipped?: boolean }>;

/** Count how many runs in a row each board has failed, so a broken one shows up on the Today page. */
export async function recordHealth(report: Report) {
  const h = await getSetting<Health>("source_health", {});
  for (const [name, v] of Object.entries(report.per_source)) {
    const cur = h[name] || { last_ok: null, fails: 0, last_error: null };
    if (v.error?.startsWith("skipped")) h[name] = { ...cur, skipped: true, last_error: v.error };
    else if (v.error && v.found === 0) h[name] = { ...cur, skipped: false, fails: cur.fails + 1, last_error: v.error };
    else h[name] = { last_ok: report.started.slice(0, 10), fails: 0, last_error: v.error || null, skipped: false };
  }
  await setSetting("source_health", h);
}
