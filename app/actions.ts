"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { COOKIE, isValidSession } from "@/lib/auth";
import { sql, setSetting, getSetting, getProfile } from "@/lib/db";
import { parseProfile, mergeAdditions, EMPTY_PROFILE, type Profile } from "@/lib/profile";
import { parseEnvelope, matchJob } from "@/lib/envelope";
import { runDaily } from "@/lib/daily";
import { sendMorningEmail } from "@/lib/email";
import { splitAnswer } from "@/lib/md";

// Server actions can be called by a POST to any page, including the public sign-in page,
// so every action checks the session itself instead of relying on proxy.ts.
async function guard() {
  if (!(await isValidSession((await cookies()).get(COOKIE)?.value))) throw new Error("Sign in first");
}

const STATUSES = ["new", "saved", "applied", "interview", "offer", "rejected", "hidden", "closed"];

export async function setStatus(id: string, status: string) {
  await guard();
  if (!STATUSES.includes(status)) return;
  await sql`update jobs set status = ${status}, updated_at = now(),
            applied_on = case when ${status} = 'applied' and applied_on is null then current_date else applied_on end
            where id = ${id}`;
  revalidatePath("/", "layout");
}

export async function saveJobDocs(id: string, form: FormData) {
  await guard();
  await sql`update jobs set cv_md = ${String(form.get("cv_md") || "")}, letter_md = ${String(form.get("letter_md") || "")},
            notes = ${String(form.get("notes") || "")}, updated_at = now() where id = ${id}`;
  revalidatePath(`/job/${encodeURIComponent(id)}`);
}

export async function saveWholeAnswer(id: string, form: FormData) {
  await guard();
  const { cv, letter, answers } = splitAnswer(String(form.get("answer") || ""));
  await sql`update jobs set cv_md = ${cv}, letter_md = ${letter},
            notes = case when ${answers} = '' then notes else ${answers} end, updated_at = now() where id = ${id}`;
  revalidatePath(`/job/${encodeURIComponent(id)}`);
}

export async function importProfile(_: unknown, form: FormData) {
  await guard();
  try {
    const { profile, warnings } = parseProfile(String(form.get("json") || ""));
    await setSetting("profile", profile);
    revalidatePath("/", "layout");
    return { ok: true, warnings };
  } catch (e) {
    return { ok: false, warnings: [(e as Error).message] };
  }
}

export async function saveProfileFields(form: FormData) {
  await guard();
  const cur = await getProfile();
  const { profile } = parseProfile({
    ...cur,
    name: form.get("name"),
    email: form.get("email"),
    phone: form.get("phone"),
    home_postcode: form.get("home_postcode"),
    max_distance_miles: form.get("max_distance_miles"),
    remote_ok: form.get("remote_ok") === "on",
    level: form.get("level"),
    min_salary: form.get("min_salary"),
    skills: form.get("skills"),
    familiar_with: form.get("familiar_with"),
    exclude_keywords: form.get("exclude_keywords"),
    target_roles: String(form.get("target_roles") || "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [name, kw = ""] = l.split(":");
        return { name: name.trim(), keywords: kw.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean) };
      }),
    voice_sample: form.get("voice_sample"),
    cv_markdown: form.get("cv_markdown"),
  });
  await setSetting("profile", profile);
  revalidatePath("/", "layout");
}

export async function saveKeys(form: FormData) {
  await guard();
  const cur = await getSetting<Record<string, string>>("keys", {});
  const next = { ...cur };
  for (const k of ["resend_key", "adzuna_id", "adzuna_key", "reed_key"]) {
    const v = String(form.get(k) || "").trim();
    if (v === "-") delete next[k];
    else if (v) next[k] = v;
  }
  await setSetting("keys", next);
  revalidatePath("/settings");
}

export async function runNow(form: FormData) {
  await guard();
  const send = form.get("send") === "1";
  try {
    await runDaily({ send });
  } catch (e) {
    await setSetting("last_error", { at: new Date().toISOString(), message: (e as Error).message });
  }
  redirect("/settings?ran=1");
}

export async function sendTestEmail() {
  await guard();
  const profile = await getProfile();
  const keys = await getSetting<Record<string, string>>("keys", {});
  const jobs = await sql`select * from jobs where excluded is null order by score desc limit 3`;
  const sample = jobs.length
    ? (jobs as never)
    : [{ id: "test", title: "Example job", company: "Example employer", location: "Remote", url: "https://example.com",
         salary_text: "£30,000", distance_miles: null, score: 80, reasons: ["this is a test"], closes: null, source: "nhs" }];
  const result = await sendMorningEmail(sample, profile, keys);
  await setSetting("last_test_email", { at: new Date().toISOString(), result });
  redirect("/settings");
}

export type ApplyResult = { ok: boolean; lines: string[]; problems: string[] };

/** One paste from the chatbot: statuses from Gmail, CVs and letters for several jobs, profile changes, new stories. */
export async function applyFromChatbot(_: unknown, form: FormData): Promise<ApplyResult> {
  await guard();
  const e = parseEnvelope(String(form.get("answer") || ""));
  const lines: string[] = [];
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
  if (updated) lines.push(`${updated} application${updated === 1 ? "" : "s"} updated`);
  if (added) lines.push(`${added} application${added === 1 ? "" : "s"} added from your email`);
  if (unmatched.length) e.problems.push(`Couldn't place: ${unmatched.join(", ")}`);

  let docs = 0;
  for (const d of e.jobs) {
    const res = await sql`update jobs set cv_md = ${d.cv}, letter_md = ${d.letter},
               notes = case when ${d.answers} = '' then notes else ${d.answers} end,
               status = case when status = 'new' then 'saved' else status end, updated_at = now()
               where id = ${d.id} returning id`;
    if (res.length) docs++;
    else e.problems.push(`No job with id ${d.id}, so its CV wasn't saved. Check the id in the brief.`);
  }
  if (docs) lines.push(`${docs} CV${docs === 1 ? "" : "s"} and letter${docs === 1 ? "" : "s"} ready to apply with`);

  const hasChanges = Object.keys(e.profile_changes).length || e.add_stories.length || e.add_familiar_with.length;
  if (hasChanges) {
    const cur = await getProfile();
    const { profile } = parseProfile({ ...cur, ...e.profile_changes });
    const merged = mergeAdditions(profile, e.add_stories, e.add_familiar_with);
    await setSetting("profile", merged);
    const what = [
      Object.keys(e.profile_changes).length ? `changed ${Object.keys(e.profile_changes).join(", ").replace(/_/g, " ")}` : "",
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
  revalidatePath("/", "layout");
  return { ok: lines.length > 0, lines, problems: e.problems };
}

export async function newBriefLink() {
  await guard();
  await setSetting("brief_token", "");
  redirect("/settings");
}

function plural(n: number, one: string, many: string) {
  return n > 0 ? `${n} ${n === 1 ? one : many}` : "";
}
