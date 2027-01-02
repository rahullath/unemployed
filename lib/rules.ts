// Which jobs are worth someone's morning. Plain rules, no AI: the same answer every day, and anyone can read why.
// Spotted a new scam? Add the wording to SCAM_PHRASES and open a pull request.
import type { Profile } from "./profile.ts";

export type Job = {
  id: string;
  source: "linkedin" | "nhs" | "adzuna" | "reed" | "alert" | "self";
  title: string;
  company: string;
  location: string;
  url: string;
  salary_text: string;
  posted: string | null; // YYYY-MM-DD
  closes: string | null;
  description: string;
  remote: boolean;
  distance_miles: number | null; // null when the place couldn't be found
};

// Training providers, recruit-and-train schemes, gig platforms and similar. Being here does NOT mean a firm is dishonest:
// these are left out because they aren't direct jobs with an employer. Scam wording is SCAM_PHRASES, below.
export const NOT_DIRECT_JOBS = new RegExp(
  [
    "itol", "it ?online ?learning", "career ?switch", "learning people", "prograd", "sparta global", "\\bfdm\\b",
    "digital futures", "solestone", "research tribe", "apex focus", "ad warrior", "newto", "alignerr", "outlier",
    "data ?annotation", "mercor", "remotasks", "back ?2 ?work", "back to work", "netcom online", "kickstart",
    "career change", "career launch", "work ready", "bootcamp", "online learning", "learning solutions", "upskill",
    "tech returners", "training (academy|group|solutions|services|provider|ltd|limited)", "the training",
    "just ?it\\b", "itcareerswitch", "code ?institute", "learn ?pac", "e-?careers",
  ].join("|"),
  "i",
);

export const SCAM_PHRASES = [
  /guaranteed (job|employment|placement|position|role)/i,
  /job guarantee/i,
  /(fully |government |free )?funded (training|course|programme|program|bootcamp)/i,
  /free (training|course|bootcamp|certification)/i,
  /(training|course|registration|enrolment|enrollment|admin|starter) fee/i,
  /pay (for|a) (your |the )?(training|course|deposit|fee)/i,
  /upfront (cost|fee|payment)/i,
  /earn while you learn/i,
  /career (change|changer)s? (programme|program|course)/i,
  /sector[- ]based work academy/i,
  /pre[- ]employment (training|programme|program|course)/i,
  /no experience (needed|required|necessary)[^.]{0,80}(analyst|developer|data|cyber|software|\bit\b)/i,
  /commission[- ]only|unlimited earning|mystery shop|pay to start|investment required|\bmlm\b|network marketing/i,
];

const NOT_A_JOB = /insight (evening|day|event|week)|open (day|evening)|webinar|work experience|talent (pool|community)|register (your )?interest/i;
const TRAINING_TITLE = /\b(apprentice(ship)?|traineeship|bootcamp|work academy)\b/i;
const TRAINEE_AT_TRAINER = /recruit|training|learning|solutions|careers|academy|resourc/i;
const SENIOR = {
  entry: /\b(senior|snr|lead|principal|head of|manager|director|chief|vice president|vp|partner|band ?[7-9])\b/i,
  mid: /\b(principal|head of|director|chief|vice president|vp|partner|band ?[89])\b/i,
  senior: /$^/,
};
const ENTRY_WORDS = /\b(junior|graduate|assistant|associate|officer|coordinator|administrator|trainee|entry|band ?[2-5])\b/i;
const AGENCY = /recruit|staffing|personnel|resourcing|talent|hays|michael page|robert half|adecco|randstad|pertemps|reed\b/i;

/** Rough yearly £ from a pay string: hourly x 1,950, daily x 230. Returns [low, high]. */
export function salaryRange(text: string): [number | null, number | null] {
  const nums = [...(text || "").replace(/,/g, "").matchAll(/£\s?(\d+(?:\.\d+)?)\s*(k)?/gi)].map((m) =>
    m[2] ? Number(m[1]) * 1000 : Number(m[1]),
  );
  if (!nums.length) return [null, null];
  const hourly = /hour|hr\b|p\/h|ph\b/i.test(text) || nums[0] < 100;
  const daily = /day|daily/i.test(text) || (nums[0] >= 100 && nums[0] < 1000);
  const scale = (n: number) => Math.round(hourly ? n * 1950 : daily ? n * 230 : n);
  const lo = scale(nums[0]);
  const hi = nums.length > 1 ? scale(nums[1]) : lo;
  return [Math.min(lo, hi), Math.max(lo, hi)];
}

export const MAX_AGE_DAYS = 21;

export function daysSince(date: string | null, today: Date): number | null {
  if (!date) return null;
  const d = new Date(date + "T00:00:00Z").getTime();
  return Number.isFinite(d) ? Math.floor((today.getTime() - d) / 86_400_000) : null;
}

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w.length > 2);
// Words that say nothing about the kind of work on their own: "Security Officer" is not a "Data Officer".
const GENERIC = new Set(("officer analyst assistant associate manager coordinator co ordinator administrator admin lead senior junior " +
  "executive specialist advisor adviser support band role team worker partner consultant graduate trainee apprentice " +
  "and the for with").split(" "));

/** Best match between the job title and the person's target roles. */
export function roleMatch(title: string, profile: Profile): { points: number; role: string | null } {
  const t = title.toLowerCase();
  const tw = new Set(words(title));
  let best = { points: 0, role: null as string | null };
  for (const role of profile.target_roles) {
    for (const k of [role.name.toLowerCase(), ...role.keywords]) {
      if (!k) continue;
      let p = 0;
      if (t.includes(k)) p = 40;
      else {
        const kw = words(k);
        const hit = kw.filter((w) => tw.has(w));
        const distinctive = hit.filter((w) => !GENERIC.has(w)).length;
        if (kw.length && hit.length === kw.length) p = 32;
        else if (kw.length > 1 && distinctive > 0 && hit.length / kw.length >= 0.5) p = 18;
      }
      if (p > best.points) best = { points: p, role: role.name };
    }
  }
  return best;
}

/** Why a job should never reach the person, or null if it may. */
export function exclusion(job: Job, profile: Profile, today = new Date()): string | null {
  const blob = `${job.title}\n${job.company}\n${job.description}`;
  if (NOT_DIRECT_JOBS.test(job.company) || NOT_DIRECT_JOBS.test(job.title)) return "training provider or scheme";
  for (const p of SCAM_PHRASES) {
    const m = blob.match(p);
    if (m) return `scam wording: "${m[0].slice(0, 40)}"`;
  }
  if (NOT_A_JOB.test(job.title)) return "not a job (event or talent pool)";
  const wantsTraining = profile.target_roles.some((r) => [r.name, ...r.keywords].some((k) => /apprentic|trainee/i.test(k)));
  if (TRAINING_TITLE.test(job.title) && !wantsTraining) return "apprenticeship or traineeship";
  if (/\btrainee\b/i.test(job.title) && TRAINEE_AT_TRAINER.test(job.company)) return "trainee role at a training firm";
  const lowBand = /\bband ?[2-5]\b/i.test(job.title) && !/\b(senior|head of|director)\b/i.test(job.title);
  if (SENIOR[profile.level].test(job.title) && !lowBand) return "too senior";
  const bad = profile.exclude_keywords.find((k) => k && job.title.toLowerCase().includes(k));
  if (bad) return `you excluded "${bad}"`;
  const closesIn = daysSince(job.closes, today);
  if (closesIn !== null && closesIn > 0) return "closed";
  const age = daysSince(job.posted, today);
  // A three-week-old advert already has hundreds of applicants and is usually being shortlisted: not worth the time.
  if (age !== null && age > MAX_AGE_DAYS) return "posted over 3 weeks ago";
  if (!job.remote || !profile.remote_ok) {
    if (job.distance_miles !== null && job.distance_miles > profile.max_distance_miles)
      return `${Math.round(job.distance_miles)} miles away`;
  }
  if (job.remote && !profile.remote_ok && job.distance_miles === null) return "remote, and you asked for on-site";
  const [, hi] = salaryRange(job.salary_text);
  if (profile.min_salary && hi !== null && hi < profile.min_salary) return `pays under £${profile.min_salary.toLocaleString("en-GB")}`;
  if (roleMatch(job.title, profile).points === 0) return "not one of your target roles";
  return null;
}

/** 0-100, higher is a better use of the person's time. Reasons are shown on the card and in the email. */
export function score(job: Job, profile: Profile, today = new Date()): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let s = 0;
  const rm = roleMatch(job.title, profile);
  s += rm.points;
  if (rm.role) reasons.push(rm.points >= 32 ? `matches ${rm.role}` : `close to ${rm.role}`);

  const text = `${job.title} ${job.description}`.toLowerCase();
  const has = (k: string) => k && new RegExp(`(^|[^a-z0-9])${k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(text);
  const skills = profile.skills.filter(has);
  const familiar = profile.familiar_with.filter(has);
  s += Math.min(15, skills.length * 3 + familiar.length);
  if (skills.length || familiar.length) reasons.push(`asks for ${[...skills, ...familiar].slice(0, 4).join(", ")}`);

  if (job.remote && profile.remote_ok) {
    s += 10;
    reasons.push("remote");
  } else if (job.distance_miles !== null) {
    const d = job.distance_miles;
    s += d <= 5 ? 10 : d <= 10 ? 6 : 2;
    reasons.push(d < 1 ? "under a mile" : `${Math.round(d)} mile${Math.round(d) === 1 ? "" : "s"}`);
  }

  const age = daysSince(job.posted, today);
  if (age !== null) {
    // Early applications get read; late ones join a pile. Freshness is the biggest lever on getting a reply.
    s += age <= 2 ? 12 : age <= 7 ? 6 : age <= 14 ? 0 : -8;
    if (age <= 2) reasons.push("posted in the last 2 days");
    else if (age > 14) reasons.push("2+ weeks old: crowded");
  }

  const [lo, hi] = salaryRange(job.salary_text);
  if (lo !== null) {
    s += 5;
    if (profile.min_salary && (hi ?? lo) >= profile.min_salary * 1.2) {
      s += 5;
      reasons.push("pays well above your minimum");
    }
  }

  if (profile.level === "entry" && ENTRY_WORDS.test(job.title)) {
    s += 5;
    reasons.push("entry-level title");
  }

  const closes = daysSince(job.closes, today);
  if (closes !== null && closes >= -3) {
    s += 3;
    reasons.push("closes within 3 days");
  }

  // Where the job came from: employers posting directly convert best; Reed is full of agency and lead-gen adverts.
  if (job.source === "nhs") {
    s += 5;
    reasons.push("posted by the employer");
  }
  if (job.source === "reed") s -= 10;
  if (AGENCY.test(job.company)) {
    s -= 5;
    reasons.push("through an agency");
  }

  return { score: Math.max(0, Math.min(100, Math.round(s))), reasons };
}
