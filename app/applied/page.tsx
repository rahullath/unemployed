import Link from "next/link";
import { Nav } from "@/components/Nav";
import { sql } from "@/lib/db";
import { setStatus } from "@/app/actions";

export const dynamic = "force-dynamic";
const NEXT = ["applied", "interview", "offer", "rejected", "closed"];

export default async function Applied() {
  const jobs = await sql`select id, title, company, url, status, applied_on from jobs
                         where status in ('applied','interview','offer','rejected') order by applied_on desc nulls last, updated_at desc`;
  const count = (s: string) => jobs.filter((j) => j.status === s).length;
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-semibold tracking-tight">Applied</h1>
        <p className="mt-1 text-muted">
          {jobs.length} sent · {count("interview")} interviews · {count("offer")} offers · {count("rejected")} rejections
        </p>
        <div className="mt-5 space-y-2">
          {jobs.map((j) => (
            <div key={j.id} className="card flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="min-w-0">
                <Link href={`/job/${encodeURIComponent(j.id)}`} className="font-medium hover:text-accent">{j.title}</Link>
                <p className="text-sm text-muted">
                  {j.company}{j.applied_on && <> · {new Date(j.applied_on).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</>}
                </p>
              </div>
              <div className="flex gap-1">
                {NEXT.map((s) => (
                  <form key={s} action={setStatus.bind(null, j.id, s)}>
                    <button className={`rounded-md px-2 py-1 text-xs ${j.status === s ? "bg-accent text-white" : "text-muted hover:bg-paper"}`}>{s}</button>
                  </form>
                ))}
              </div>
            </div>
          ))}
          {!jobs.length && <p className="text-muted">Nothing yet. Press "I applied" on a job and it shows up here.</p>}
        </div>
      </main>
    </>
  );
}
