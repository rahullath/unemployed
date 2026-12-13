"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { COOKIE, isValidSession } from "@/lib/auth";
import { sql, setSetting, getSetting } from "@/lib/db";
import { parseProfile, EMPTY_PROFILE, type Profile } from "@/lib/profile";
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
  const cur = await getSetting<Profile>("profile", EMPTY_PROFILE);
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
  const profile = await getSetting<Profile>("profile", EMPTY_PROFILE);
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
