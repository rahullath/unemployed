// The daily brief: the playbook plus everything the chatbot needs, as plain text. Served at /brief/<token>
// and behind the "Copy today's brief" button.
import { PLAYBOOK } from "./playbook.ts";
import type { Profile } from "./profile.ts";
import { niceSalary, shortPlace } from "./md.ts";
import { daysQuiet, noReply } from "./followup.ts";

export type BriefJob = {
  id: string; title: string; company: string; location: string; url: string; salary_text: string; source: string;
  closes: string | Date | null; posted?: string | Date | null; reasons: string[]; score: number; description: string;
  status: string; applied_on?: string | Date | null; role?: string | null; updated_at?: string | Date | null;
};
export type BriefState = { gmailCheckedUntil: string | null; lastReview: string | null; appliedSinceReview: number; lastRunNote: string };

const ymd = (d: string | Date | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : "");
const REPLIED = new Set(["interview", "offer"]);
const SENT = new Set(["applied", "interview", "offer", "rejected"]);

/** Reply rates by role and by source, overall and for the last 10 applications. */
export function stats(tracker: BriefJob[], today = new Date()) {
  const sent = tracker.filter((j) => SENT.has(j.status));
  const silentDays = (j: BriefJob) => (j.applied_on ? (today.getTime() - new Date(j.applied_on).getTime()) / 86_400_000 : 0);
  const line = (rows: BriefJob[]) => {
    const replies = rows.filter((j) => REPLIED.has(j.status)).length;
    const rejected = rows.filter((j) => j.status === "rejected").length;
    const silent = rows.filter((j) => j.status === "applied" && silentDays(j) > 14).length;
    return `${rows.length} sent, ${replies} interview/offer, ${rejected} rejected, ${silent} silent 14+ days`;
  };
  const by = (key: (j: BriefJob) => string) => {
    const groups = new Map<string, BriefJob[]>();
    for (const j of sent) groups.set(key(j), [...(groups.get(key(j)) || []), j]);
    return [...groups.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, rows]) => `- ${k}: ${line(rows)}`);
  };
  const last10 = [...sent].sort((a, b) => ymd(b.applied_on).localeCompare(ymd(a.applied_on))).slice(0, 10);
  return [
    `All time: ${line(sent)}`,
    `Last 10: ${line(last10)}`,
    "By role:", ...by((j) => j.role || "other"),
    "By source:", ...by((j) => j.source),
  ].join("\n");
}

function jobBlock(j: BriefJob, n: number) {
  const bits = [j.company, shortPlace(j.location), niceSalary(j.salary_text), j.closes ? `closes ${ymd(j.closes)}` : ""].filter(Boolean);
  return `${n}. [${j.id}] ${j.title}
   ${bits.join(" · ")}
   Why it's here: ${j.reasons.join(", ")} (score ${j.score})
   Link: ${j.url}
   Advert: ${j.description ? j.description.slice(0, 1500) : "(not included: open the link, or ask them to paste it)"}`;
}

export function buildBrief(a: { profile: Profile; today: BriefJob[]; more: BriefJob[]; tracker: BriefJob[]; state: BriefState; now?: Date }) {
  const now = a.now ?? new Date();
  const p = a.profile;
  const stories = p.stories.length
    ? p.stories.map((s, i) => `${i + 1}. ${s.title}${s.when ? ` (${s.when})` : ""}: ${s.what}${s.result ? ` Result: ${s.result}` : ""}${s.skills.length ? ` [${s.skills.join(", ")}]` : ""}`).join("\n")
    : "(none yet: do DIG)";
  const tracker = a.tracker.length
    ? a.tracker.map((j) => `- [${j.id}] ${ymd(j.applied_on) || "no date"} · ${j.status}${noReply(j, now) ? ` (no reply, ${daysQuiet(j, now)} days)` : ""} · ${j.title} · ${j.company}`).join("\n")
    : "(nothing sent yet)";
  return `${PLAYBOOK}
==================================================================
# DATA (today is ${ymd(now)})

## STATE
Gmail checked until: ${a.state.gmailCheckedUntil || "never"}
Last review: ${a.state.lastReview || "never"}
Applications since last review: ${a.state.appliedSinceReview}
Last search: ${a.state.lastRunNote}

## TODAY'S JOBS (best first; scams, training schemes, senior and far jobs already removed)
${a.today.length ? a.today.map((j, i) => jobBlock(j, i + 1)).join("\n\n") : "(none new today: use MORE OPEN JOBS, or do DIG/REVIEW)"}

## MORE OPEN JOBS
${a.more.length ? a.more.map((j, i) => `${a.today.length + i + 1}. [${j.id}] ${j.title} · ${j.company} · ${shortPlace(j.location)} · score ${j.score} · ${j.url}`).join("\n") : "(none)"}

## TRACKER (applications so far)
${tracker}

## STATS
${stats(a.tracker, now)}

## PROFILE
Name: ${p.name}
Contact: ${[p.phone, p.email, ...p.links].filter(Boolean).join(" · ")}
Home: ${p.home_postcode}, up to ${p.max_distance_miles} miles${p.remote_ok ? ", remote fine" : ", no remote"}
Level: ${p.level}${p.min_salary ? ` · minimum £${p.min_salary.toLocaleString("en-GB")}` : ""}
Right to work: ${p.right_to_work || "(not given)"}
Target roles: ${p.target_roles.map((r) => `${r.name} (${r.keywords.join(", ")})`).join("; ")}
Never show: ${p.exclude_keywords.join(", ") || "(nothing)"}
Skills (confident): ${p.skills.join(", ") || "(none listed)"}
Familiar with: ${p.familiar_with.join(", ") || "(none listed)"}

### STORIES (${p.stories.length})
${stories}

### FORM ANSWERS
${Object.entries(p.form_answers).map(([k, v]) => `${k}: ${v}`).join("\n") || "(none)"}

### VOICE (write letters to sound like this)
${p.voice_sample || "(not given: plain, warm, short sentences)"}

### CURRENT CV
${p.cv_markdown || "(not added yet)"}
`;
}
