// The profile is the single source of truth about the person. Their chatbot writes it (see SETUP_WITH_YOUR_CHATBOT.md),
// they paste it into the Profile page, and everything else reads from it.

export type TargetRole = { name: string; keywords: string[] };

/** One thing the person did, anywhere (job, course, volunteering, family business, hobby), told so a CV can use it. */
export type Story = { title: string; when: string; what: string; result: string; skills: string[] };

export type Profile = {
  name: string;
  email: string;
  phone: string;
  home_postcode: string;
  max_distance_miles: number;
  remote_ok: boolean;
  target_roles: TargetRole[];
  exclude_keywords: string[];
  level: "entry" | "mid" | "senior";
  min_salary: number;
  skills: string[];
  familiar_with: string[];
  stories: Story[];
  right_to_work: string;
  links: string[];
  cv_markdown: string;
  voice_sample: string;
  form_answers: Record<string, string>;
};

export const EMPTY_PROFILE: Profile = {
  name: "",
  email: "",
  phone: "",
  home_postcode: "",
  max_distance_miles: 15,
  remote_ok: true,
  target_roles: [],
  exclude_keywords: [],
  level: "entry",
  min_salary: 0,
  skills: [],
  familiar_with: [],
  stories: [],
  right_to_work: "",
  links: [],
  cv_markdown: "",
  voice_sample: "",
  form_answers: {},
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());
const strs = (v: unknown) =>
  (Array.isArray(v) ? v : typeof v === "string" ? v.split(/[,\n]/) : []).map(str).filter(Boolean);
const num = (v: unknown, d: number) => {
  if (v == null || String(v).trim() === "") return d;
  const n = Number(String(v ?? "").replace(/[£,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : d;
};

/** Accepts whatever a chatbot produced (extra keys, strings instead of lists, a ```json fence) and returns a clean Profile. */
export function parseProfile(input: unknown): { profile: Profile; warnings: string[] } {
  let raw: unknown = input;
  if (typeof input === "string") {
    const text = input.trim();
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    const body = fenced ? fenced[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    try {
      raw = JSON.parse(body);
    } catch {
      throw new Error("That doesn't look like the profile block. Copy everything between the first { and the last }.");
    }
  }
  const r = (raw ?? {}) as Record<string, unknown>;
  const roles = (Array.isArray(r.target_roles) ? r.target_roles : strs(r.target_roles)).map((x) =>
    typeof x === "string"
      ? { name: x, keywords: [x.toLowerCase()] }
      : { name: str((x as TargetRole).name), keywords: strs((x as TargetRole).keywords).map((k) => k.toLowerCase()) },
  ).filter((t) => t.name);
  for (const t of roles) if (!t.keywords.length) t.keywords = [t.name.toLowerCase()];
  const level = str(r.level).toLowerCase();
  const stories = parseStories(r.stories);
  const answers: Record<string, string> = {};
  if (r.form_answers && typeof r.form_answers === "object")
    for (const [k, v] of Object.entries(r.form_answers as Record<string, unknown>)) if (str(v)) answers[str(k)] = str(v);

  const profile: Profile = {
    name: str(r.name),
    email: str(r.email),
    phone: str(r.phone),
    home_postcode: str(r.home_postcode).toUpperCase(),
    max_distance_miles: num(r.max_distance_miles, 15),
    remote_ok: r.remote_ok === undefined ? true : Boolean(r.remote_ok) && r.remote_ok !== "false",
    target_roles: roles,
    exclude_keywords: strs(r.exclude_keywords).map((k) => k.toLowerCase()),
    level: level === "mid" || level === "senior" ? level : "entry",
    min_salary: num(r.min_salary, 0),
    skills: strs(r.skills),
    familiar_with: strs(r.familiar_with),
    stories,
    right_to_work: str(r.right_to_work),
    links: strs(r.links),
    cv_markdown: str(r.cv_markdown),
    voice_sample: str(r.voice_sample),
    form_answers: answers,
  };
  const warnings: string[] = [];
  if (!profile.email) warnings.push("No email: the morning list has nowhere to go.");
  if (!profile.home_postcode) warnings.push("No home postcode: distances can't be worked out, so only remote jobs are sure to fit.");
  if (!profile.target_roles.length) warnings.push("No target roles: the search doesn't know what to look for.");
  if (!profile.cv_markdown) warnings.push("No CV text: prompt packs will be thin.");
  if (profile.stories.length < 5) warnings.push(`Only ${profile.stories.length} stories saved. Ask your chatbot to "dig": more stories make much stronger CVs.`);
  return { profile, warnings };
}

export function parseStories(v: unknown): Story[] {
  return (Array.isArray(v) ? v : [])
    .map((x) => {
      const o = (typeof x === "string" ? { what: x } : x ?? {}) as Record<string, unknown>;
      return { title: str(o.title), when: str(o.when), what: str(o.what), result: str(o.result), skills: strs(o.skills) };
    })
    .filter((s) => s.title || s.what);
}

/** Add stories and tools without duplicating ones already saved (same title, or same tool name). */
export function mergeAdditions(p: Profile, stories: Story[], familiar: string[]): Profile {
  const titles = new Set(p.stories.map((s) => s.title.toLowerCase()));
  const tools = new Set([...p.skills, ...p.familiar_with].map((t) => t.toLowerCase()));
  return {
    ...p,
    stories: [...p.stories, ...stories.filter((s) => !s.title || !titles.has(s.title.toLowerCase()))],
    familiar_with: [...p.familiar_with, ...familiar.filter((t) => !tools.has(t.toLowerCase()))],
  };
}
