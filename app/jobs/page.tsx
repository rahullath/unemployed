import { Page } from "@/components/Page";
import { JobCard, type JobRow } from "@/components/JobCard";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AllJobs({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show } = await searchParams;
  const filtered = show === "filtered";
  const jobs = (filtered
    ? await sql`select * from jobs where excluded is not null order by found_on desc, title limit 200`
    : await sql`select * from jobs where excluded is null and status in ('new','saved')
                and (closes is null or closes >= current_date) and (posted is null or posted >= current_date - 21) order by score desc limit 200`) as unknown as JobRow[];
  return (
    <Page eyebrow="Jobs" title={filtered ? "Filtered out" : "All open jobs"}
      sub={<>{filtered ? "Dropped by your filters, with the reason. If something good is here, loosen that filter on your Profile." : "Everything still open, best fit first."}{" "}
        <a className="link tap" href={filtered ? "/jobs" : "/jobs?show=filtered"}>{filtered ? "Back to open jobs" : "See what was filtered out"}</a></>}>
        <div className="mt-6 space-y-3">
          {filtered
            ? jobs.map((j) => (
                <div key={j.id} className="card flex items-center justify-between gap-3 p-4 text-sm">
                  <a href={j.url} target="_blank" rel="noreferrer" className="min-w-0 py-2 hover:underline sm:truncate">
                    {j.title} · <span className="text-muted">{j.company}</span>
                  </a>
                  <span className="chip shrink-0">{j.excluded}</span>
                </div>
              ))
            : jobs.map((j) => <JobCard key={j.id} job={j} />)}
          {!jobs.length && <p className="card p-6 text-center text-muted">Nothing here yet.</p>}
        </div>
    </Page>
  );
}
