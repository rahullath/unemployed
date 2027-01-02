import Link from "next/link";
import { ShareApp } from "@/components/ShareApp";
import { Page } from "@/components/Page";
import { StatusPill } from "@/components/JobCard";
import { sql } from "@/lib/db";
import { setStatus } from "@/app/actions";

export const dynamic = "force-dynamic";
const NEXT = ["applied", "interview", "offer", "rejected", "closed"];

export default async function Applied() {
  const jobs = await sql`select id, title, company, url, status, applied_on from jobs
                         where status in ('applied','interview','offer','rejected') order by applied_on desc nulls last, updated_at desc`;
  const count = (s: string) => jobs.filter((j) => j.status === s).length;
  return (
    <Page eyebrow="Applied" title="Your applications" sub="Your AI updates these from your email. Tap a status to change it yourself.">
        <div className="mt-6 grid grid-cols-4 gap-2">
          {([["sent", jobs.length, "bg-white"], ["interviews", count("interview"), "bg-sun"], ["offers", count("offer"), "bg-mint"], ["no", count("rejected"), "bg-rose/60"]] as const).map(([k, n, bg]) => (
            <div key={k} className={`rounded-2xl border border-line/70 p-3 text-center ${bg}`}>
              <p className="display text-2xl">{n}</p><p className="text-xs text-muted">{k}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 space-y-2">
          {jobs.map((j) => (
            <div key={j.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2"><Link href={`/job/${encodeURIComponent(j.id)}`} className="font-medium hover:underline">{j.title}</Link><StatusPill status={j.status} /></div>
                <p className="text-sm text-muted">
                  {j.company}{j.applied_on && <> · {new Date(j.applied_on).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</>}
                </p>
              </div>
              <div className="flex flex-wrap gap-1 rounded-full bg-paper p-1">
                {NEXT.map((s) => (
                  <form key={s} action={setStatus.bind(null, j.id, s)}>
                    <button className={`rounded-full px-2.5 py-1 text-xs transition ${j.status === s ? "bg-ink text-white" : "text-muted hover:bg-white hover:text-ink"}`}>{s}</button>
                  </form>
                ))}
              </div>
            </div>
          ))}
          {!jobs.length && <p className="card p-6 text-center text-muted">Nothing yet. Press "I applied" on a job and it shows up here.</p>}
        </div>
        <div className="mt-8"><ShareApp /></div>
    </Page>
  );
}
