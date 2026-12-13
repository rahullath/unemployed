import { hasDb, sql, getSetting, setSetting } from "@/lib/db";
import { loadBrief } from "@/lib/briefdata";
import { parseEnvelope, toRaw } from "@/lib/envelope";
import { applyEnvelope } from "@/lib/apply";
import { runDaily, storeJobs } from "@/lib/daily";
import { getProfile } from "@/lib/db";
import { handleBody, sameSecret, type Tool } from "@/lib/mcp";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// The person's AI connects here with the private address shown on the Connect page. The long random token in the
// address is the only key: anyone holding it can read and change this site's data, so it can be replaced on that page.

const day = (d: unknown) => (d ? new Date(d as string).toISOString().slice(0, 10) : "");
const line = (j: Record<string, any>) =>
  `[${j.id}] ${j.title} — ${j.company}, ${j.location || "?"}` +
  (j.salary_text ? `, ${j.salary_text}` : "") +
  ` · score ${j.score} · ${j.status}` +
  (j.closes ? ` · closes ${day(j.closes)}` : "") +
  (j.applied_on ? ` · applied ${day(j.applied_on)}` : "") +
  (j.cv_md ? " · CV ready" : "");

const STATUSES = ["new", "saved", "applied", "interview", "offer", "rejected", "hidden", "closed"];
const jobShape = {
  type: "object",
  properties: {
    title: { type: "string" }, company: { type: "string" }, location: { type: "string" },
    url: { type: "string", description: "Link to the advert" }, salary: { type: "string" },
    closes: { type: "string", description: "YYYY-MM-DD" }, description: { type: "string" },
    from: { type: "string", description: "Where it was found, e.g. 'Civil Service Jobs alert'" },
  },
  required: ["title", "company"],
};

const TOOLS: Tool[] = [
  {
    name: "get_brief",
    description: "Today's session brief: the rules for this session, today's best jobs with their adverts, the application tracker, results stats and the person's profile. Call this first, every session.",
    inputSchema: { type: "object", properties: {} },
    run: async () => {
      await setSetting("agent_last_seen", new Date().toISOString());
      return `CONNECTED MODE: you are connected to the site directly. Where the brief says to hand back a block for the
person to paste, call save_session with that block instead, then tell them in one line what is ready.
Use add_jobs for jobs you find in job-alert emails. Use set_status for quick status changes.\n\n` + (await loadBrief());
    },
  },
  {
    name: "save_session",
    description: "Save the session's results in one go: the full block that starts with === UPDATES === (application statuses, add_jobs, profile changes, stories) followed by one === JOB <id> === section per application with ## CV, ## COVER LETTER and ## FORM ANSWERS.",
    inputSchema: { type: "object", properties: { block: { type: "string" } }, required: ["block"] },
    run: async ({ block }) => {
      const r = await applyEnvelope(parseEnvelope(String(block || "")));
      return [...r.lines.map((l) => "Saved: " + l), ...r.problems.map((p) => "Problem: " + p)].join("\n") || "Nothing to save.";
    },
  },
  {
    name: "list_jobs",
    description: "List jobs on the site. show: 'today' (new, best first), 'ready' (CV written, not applied yet), 'applied' (the tracker), 'filtered' (dropped by the filters, with reasons), 'all'.",
    inputSchema: {
      type: "object",
      properties: { show: { type: "string", enum: ["today", "ready", "applied", "filtered", "all"] }, limit: { type: "number" } },
    },
    run: async ({ show = "today", limit = 25 }) => {
      const n = Math.min(Math.max(Number(limit) || 25, 1), 100);
      const rows =
        show === "ready" ? await sql`select * from jobs where status = 'saved' order by updated_at desc limit ${n}`
        : show === "applied" ? await sql`select * from jobs where status in ('applied','interview','offer','rejected') order by applied_on desc nulls last limit ${n}`
        : show === "filtered" ? await sql`select * from jobs where excluded is not null order by found_on desc limit ${n}`
        : show === "all" ? await sql`select * from jobs order by updated_at desc limit ${n}`
        : await sql`select * from jobs where excluded is null and status = 'new' and (closes is null or closes >= current_date)
                    order by found_on desc, score desc limit ${n}`;
      if (!rows.length) return "No jobs in that list.";
      return rows.map((j) => line(j) + (j.excluded ? ` · filtered: ${j.excluded}` : "")).join("\n");
    },
  },
  {
    name: "get_job",
    description: "Everything about one job: the advert text, the CV, letter and form answers saved for it, and notes.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    run: async ({ id }) => {
      const [j] = await sql`select * from jobs where id = ${String(id)}`;
      if (!j) throw new Error(`No job with id ${id}. Use list_jobs to see ids.`);
      return [line(j), `Link: ${j.url || "none"}`, j.excluded ? `Filtered out: ${j.excluded}` : "",
        `\nADVERT:\n${j.description || "(no text saved: open the link)"}`,
        j.cv_md ? `\nCV:\n${j.cv_md}` : "", j.letter_md ? `\nCOVER LETTER:\n${j.letter_md}` : "",
        j.notes ? `\nNOTES / FORM ANSWERS:\n${j.notes}` : ""].filter(Boolean).join("\n");
    },
  },
  {
    name: "set_status",
    description: "Change one job's status: saved, applied, interview, offer, rejected, hidden (not for me) or closed. Adds an optional dated note.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" }, status: { type: "string", enum: STATUSES }, note: { type: "string" } },
      required: ["id", "status"],
    },
    run: async ({ id, status, note }) => {
      if (!STATUSES.includes(status)) throw new Error("Unknown status");
      const today = new Date().toISOString().slice(0, 10);
      const n = note ? `${today} ${status}: ${String(note).slice(0, 300)}` : "";
      const res = await sql`update jobs set status = ${status}, updated_at = now(),
        applied_on = case when ${status} = 'applied' and applied_on is null then current_date else applied_on end,
        notes = case when ${n} = '' then notes else ${n} || E'\n' || notes end
        where id = ${String(id)} returning title, company`;
      if (!res.length) throw new Error(`No job with id ${id}.`);
      return `${res[0].title} at ${res[0].company} is now ${status}.`;
    },
  },
  {
    name: "add_jobs",
    description: "Add jobs found outside the site's own search, mostly from job-alert emails (NHS Jobs, Civil Service Jobs, council and university boards, LinkedIn/Indeed alerts). They are filtered and scored like every other job. Skip anything already listed.",
    inputSchema: { type: "object", properties: { jobs: { type: "array", items: jobShape } }, required: ["jobs"] },
    run: async ({ jobs }) => {
      const raws = (Array.isArray(jobs) ? jobs : []).map(toRaw).filter((r) => r !== null);
      if (!raws.length) throw new Error("Each job needs at least a title and a company.");
      const r = await storeJobs(raws, await getProfile());
      return `${r.new} added (${raws.length - r.new} already known). ${r.kept} passed the filters.` +
        (r.dropped.length ? `\nFiltered out: ${r.dropped.join("; ")}` : "") +
        (r.ids.length ? `\nNew ids: ${r.ids.join(", ")}` : "");
    },
  },
  {
    name: "run_search",
    description: "Run the job search now (it also runs by itself every morning). Takes up to a few minutes. Reports what each job board returned and any board that failed.",
    inputSchema: { type: "object", properties: {} },
    run: async () => {
      const r = await runDaily({ send: false });
      return `${r.found} found, ${r.new} new, ${r.kept} kept, ${r.picked} picked for today.\n` +
        Object.entries(r.per_source).map(([k, v]) => `${k}: ${v.found}${v.error ? ` (${v.error})` : ""}`).join("\n");
    },
  },
];

async function allowed(token: string) {
  if (!hasDb) return false;
  return sameSecret(token, await getSetting<string>("agent_token", ""));
}

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!(await allowed(token))) return new Response("Not found", { status: 404 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  const out = await handleBody(body, TOOLS);
  if (!out) return new Response(null, { status: 202 });
  return Response.json(out, { headers: { "Cache-Control": "no-store" } });
}

// Stateless server: no event stream to open and no session to end.
export async function GET() {
  return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
}
export async function DELETE() {
  return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
}
