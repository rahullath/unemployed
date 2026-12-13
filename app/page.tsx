import Link from "next/link";
import { Nav } from "@/components/Nav";
import { JobCard, type JobRow } from "@/components/JobCard";
import { hasDb, sql, getSetting } from "@/lib/db";
import { EMPTY_PROFILE, type Profile } from "@/lib/profile";
import { groupByPlace } from "@/lib/email";

export const dynamic = "force-dynamic";

export default async function Today() {
  if (!hasDb) return <NoDb />;
  const profile = await getSetting<Profile>("profile", EMPTY_PROFILE);
  const today = (await sql`
    select * from jobs where excluded is null and status in ('new','saved')
      and (closes is null or closes >= current_date)
      and (emailed_on = (select max(emailed_on) from jobs) or emailed_on is null)
    order by (emailed_on is not null) desc, score desc limit 10`) as unknown as JobRow[];
  const groups = groupByPlace(today as never) as unknown as [string, JobRow[]][];
  const setupDone = profile.target_roles.length > 0;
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
              <li><Link className="text-accent underline" href="/settings">Add your email key and run the first search</Link>.</li>
            </ol>
          </div>
        ) : today.length === 0 ? (
          <p className="mt-4 text-muted">Nothing new yet. The search runs every morning; you can also <Link className="text-accent underline" href="/settings">run it now</Link>.</p>
        ) : (
          <>
            <p className="mt-1 text-muted">Your {today.length} best jobs, grouped by place. Scams and training schemes are already gone.</p>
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
