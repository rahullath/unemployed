import Link from "next/link";
import { Nav } from "@/components/Nav";
import { JobCard, type JobRow } from "@/components/JobCard";
import { hasDb, sql, getSetting, getProfile } from "@/lib/db";
import { EMPTY_PROFILE, type Profile } from "@/lib/profile";
import { groupByPlace } from "@/lib/email";
import { Session } from "@/components/Session";
import { ReadyCard } from "@/components/ReadyCard";
import { briefToken, loadBrief, todaysJobs } from "@/lib/briefdata";

export const dynamic = "force-dynamic";

export default async function Today() {
  if (!hasDb) return <NoDb />;
  const profile = await getProfile();
  const today = (await todaysJobs()) as unknown as JobRow[];
  const groups = groupByPlace(today as never) as unknown as [string, JobRow[]][];
  const setupDone = profile.target_roles.length > 0;
  const ready = await sql`select id, title, company, location, url, letter_md from jobs
                          where status = 'saved' and cv_md <> '' order by updated_at desc`;
  const brief = setupDone ? await loadBrief() : "";
  const host = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  const link = setupDone ? `${host}/brief/${await briefToken()}` : "";
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          {profile.name ? `Morning, ${profile.name.split(" ")[0]}.` : "Today"}
        </h1>
        {!setupDone ? (
          <div className="card mt-6 p-5">
            <p className="font-medium">Two steps to your first list</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted">
              <li><Link className="text-accent underline" href="/profile">Add your profile</Link> (paste what your chatbot gave you).</li>
              <li><Link className="text-accent underline" href="/settings">Run the first search</Link>.</li>
            </ol>
          </div>
        ) : (
          <>
            <Session brief={brief} link={link} />
            {ready.length > 0 && (
              <section className="mt-8">
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-accent">Ready to apply ({ready.length})</h2>
                <div className="space-y-3">{ready.map((j) => <ReadyCard key={j.id} job={j as never} />)}</div>
              </section>
            )}
            <h2 className="mt-10 text-lg font-semibold">Today's jobs</h2>
            {today.length === 0 ? (
              <p className="mt-1 text-muted">Nothing new yet. The search runs every morning; you can also <Link className="text-accent underline" href="/settings">run it now</Link>.</p>
            ) : (
              <p className="mt-1 text-muted">Your {today.length} best, grouped by place. Scams and training schemes are already gone.</p>
            )}
            {groups.map(([place, jobs]) => (
              <section key={place} className="mt-6">
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-accent">{place}</h2>
                <div className="space-y-3">{jobs.map((j) => <JobCard key={j.id} job={j} />)}</div>
              </section>
            ))}
          </>
        )}
      </main>
    </>
  );
}

function NoDb() {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="text-2xl font-semibold">Almost there</h1>
      <p className="mt-3 text-muted">
        This site isn't connected to a database yet. In Vercel, open the project → Storage → Connect Database → Supabase
        (free), then redeploy. Your setup guide walks through it.
      </p>
    </main>
  );
}
