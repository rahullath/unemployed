import { Nav } from "@/components/Nav";
import { JobCard, type JobRow } from "@/components/JobCard";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AllJobs({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show } = await searchParams;
  const filtered = show === "filtered";
  const jobs = (filtered
    ? await sql`select * from jobs where excluded is not null order by found_on desc, title limit 200`
    : await sql`select * from jobs where excluded is null and status in ('new','saved')
                and (closes is null or closes >= current_date) order by score desc limit 200`) as unknown as JobRow[];
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <div className="flex items-baseline justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">{filtered ? "Filtered out" : "All open jobs"}</h1>
          <a className="text-sm text-accent underline" href={filtered ? "/jobs" : "/jobs?show=filtered"}>
            {filtered ? "Back to open jobs" : "See what was filtered out, and why"}
          </a>
        </div>
        <div className="mt-5 space-y-3">
          {filtered
            ? jobs.map((j) => (
                <div key={j.id} className="card flex items-center justify-between gap-3 p-3 text-sm">
                  <a href={j.url} target="_blank" rel="noreferrer" className="min-w-0 truncate hover:text-accent">
                    {j.title} · <span className="text-muted">{j.company}</span>
                  </a>
                  <span className="chip shrink-0">{j.excluded}</span>
                </div>
              ))
            : jobs.map((j) => <JobCard key={j.id} job={j} />)}
          {!jobs.length && <p className="text-muted">Nothing here yet.</p>}
        </div>
      </main>
    </>
  );
}
