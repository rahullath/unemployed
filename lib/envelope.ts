// Reads the block the chatbot hands back (format defined in lib/playbook.ts). Forgiving about fences, bold markers,
// trailing commas and chatter before or after, because people paste whatever the chatbot printed.
import { splitAnswer } from "./md.ts";
import { parseStories, type Story } from "./profile.ts";
import type { Raw } from "./sources.ts";

export type AppUpdate = { id?: string; company: string; title: string; status: string; date?: string; note?: string };
export type Envelope = {
  applications: AppUpdate[];
  profile_changes: Record<string, unknown>;
  add_stories: Story[];
  add_familiar_with: string[];
  gmail_checked_until: string | null;
  review_done: boolean;
  jobs: { id: string; cv: string; letter: string; answers: string }[];
  add_jobs: Raw[];
  problems: string[];
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9|]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);

/** A job the assistant found in a job-alert email (or the person found), in the same shape the boards return. */
export function toRaw(a: Record<string, unknown>): Raw | null {
  const s = (k: string) => String(a?.[k] ?? "").trim();
  const title = s("title"), company = s("company");
  if (!title || !company) return null;
  const location = s("location");
  const closes = /^\d{4}-\d{2}-\d{2}$/.test(s("closes")) ? s("closes") : null;
  return {
    id: "alert:" + slug(`${company}|${title}|${location}`),
    source: "alert",
    title, company, location,
    url: /^https?:\/\//.test(s("url")) ? s("url") : "",
    salary_text: s("salary"),
    posted: new Date().toISOString().slice(0, 10),
    closes,
    description: (s("description") + (s("from") ? `\n(found in: ${s("from")})` : "")).slice(0, 6000),
    remote: /\b(remote|home[- ]?based|work from home)\b/i.test(location),
  } as Raw;
}

const MARK = /^[\s#*_>`]*={3,}\s*(UPDATES|JOB\s+(.+?))\s*={3,}[\s*_`]*$/i;
// The chatbot's sign-off after the block ("Copy everything from === UPDATES === down...") isn't part of any document.
const TAIL = /^\s*[*_]*\s*(copy everything|paste (this|it|everything|the whole)|that'?s today|done for today|now (open|paste))/i;
const STATUSES = new Set(["applied", "interview", "offer", "rejected", "closed"]);
const ALLOWED_CHANGES = new Set(["target_roles", "exclude_keywords", "max_distance_miles", "remote_ok", "level", "min_salary", "skills", "voice_sample", "form_answers"]);

function looseJson(text: string): Record<string, unknown> {
  const t = text.replace(/^\s*```[a-z]*\s*$/gim, "");
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start < 0 || end < start) return {};
  const body = t.slice(start, end + 1).replace(/,\s*([}\]])/g, "$1").replace(/[“”]/g, '"');
  return JSON.parse(body);
}

export function parseEnvelope(text: string): Envelope {
  const out: Envelope = {
    applications: [], profile_changes: {}, add_stories: [], add_familiar_with: [], gmail_checked_until: null,
    review_done: false, jobs: [], add_jobs: [], problems: [],
  };
  const sections: { kind: "updates" | "job"; id: string; lines: string[] }[] = [];
  for (const line of (text || "").split("\n")) {
    const m = line.match(MARK);
    if (m) sections.push({ kind: m[2] ? "job" : "updates", id: (m[2] || "").replace(/^\[|\]$/g, "").trim(), lines: [] });
    else if (sections.length) sections[sections.length - 1].lines.push(line);
  }
  if (!sections.length) {
    out.problems.push("No === UPDATES === or === JOB === lines found. Ask your chatbot to answer in the OUTPUT FORMAT.");
    return out;
  }
  for (const s of sections) {
    const cut = s.lines.findIndex((l) => TAIL.test(l));
    const body = (cut >= 0 ? s.lines.slice(0, cut) : s.lines).join("\n").replace(/^\s*```[a-z]*\s*$/gim, "").trim();
    if (s.kind === "job") {
      if (!s.id) continue;
      const { cv, letter, answers } = splitAnswer(body);
      out.jobs.push({ id: s.id, cv, letter, answers });
      continue;
    }
    let u: Record<string, any>;
    try {
      u = looseJson(body);
    } catch {
      out.problems.push("The UPDATES part isn't valid JSON, so statuses and profile changes were skipped. The CVs were still saved.");
      continue;
    }
    for (const a of Array.isArray(u.applications) ? u.applications : []) {
      const status = String(a?.status || "").toLowerCase().trim();
      if (!STATUSES.has(status)) continue;
      out.applications.push({
        id: a.id ? String(a.id).replace(/^\[|\]$/g, "") : undefined,
        company: String(a.company || ""), title: String(a.title || ""), status,
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(a.date || "")) ? String(a.date) : undefined,
        note: a.note ? String(a.note).slice(0, 300) : undefined,
      });
    }
    if (u.profile_changes && typeof u.profile_changes === "object")
      for (const [k, v] of Object.entries(u.profile_changes)) {
        if (ALLOWED_CHANGES.has(k)) out.profile_changes[k] = v;
        else out.problems.push(`Ignored a change to "${k}" (not something the chatbot may change).`);
      }
    out.add_stories.push(...parseStories(u.add_stories));
    if (Array.isArray(u.add_familiar_with)) out.add_familiar_with.push(...u.add_familiar_with.map(String).map((x: string) => x.trim()).filter(Boolean));
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(u.gmail_checked_until || ""))) out.gmail_checked_until = String(u.gmail_checked_until);
    if (u.review_done === true) out.review_done = true;
    for (const a of Array.isArray(u.add_jobs) ? u.add_jobs : []) {
      const r = toRaw(a);
      if (r) out.add_jobs.push(r);
    }
  }
  return out;
}

const norm = (s: string) =>
  (s || "").toLowerCase().replace(/\b(ltd|limited|plc|llp|nhs|foundation|trust|the|uk)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();

/** Find which tracked job an update is about, when the chatbot didn't give an id. */
export function matchJob<T extends { id: string; company: string; title: string }>(u: AppUpdate, jobs: T[]): T | null {
  if (u.id) {
    const byId = jobs.find((j) => j.id === u.id);
    if (byId) return byId;
  }
  const c = norm(u.company);
  const tw = new Set(norm(u.title).split(" ").filter((w) => w.length > 2));
  let best: T | null = null;
  let bestScore = 0;
  for (const j of jobs) {
    const jc = norm(j.company);
    if (!c || !jc || !(jc.includes(c) || c.includes(jc))) continue;
    const jw = norm(j.title).split(" ").filter((w) => w.length > 2);
    const overlap = jw.length && tw.size ? jw.filter((w) => tw.has(w)).length / Math.max(jw.length, tw.size) : 0;
    if (overlap > bestScore) [best, bestScore] = [j, overlap];
  }
  return bestScore >= 0.5 ? best : null;
}
