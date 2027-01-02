import Link from "next/link";
import { Page } from "@/components/Page";
import { JobCard, type JobRow } from "@/components/JobCard";
import { hasDb, sql, getSetting, getProfile } from "@/lib/db";
import { groupByPlace } from "@/lib/email";
import { Session } from "@/components/Session";
import { ReadyCard } from "@/components/ReadyCard";
import { SearchHealth } from "@/components/SearchHealth";
import { AddJob } from "@/components/AddJob";
import { briefToken, loadBrief, todaysJobs, siteUrl } from "@/lib/briefdata";

export const dynamic = "force-dynamic";

function greeting(name: string) {
  const h = Number(new Date().toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/London" }));
  const first = name ? `, ${name.split(" ")[0]}` : "";
  return (h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening") + first + ".";
}

export default async function Today() {
  if (!hasDb) return <NoDb />;
  const profile = await getProfile();
  const today = (await todaysJobs()) as unknown as JobRow[];
  const groups = groupByPlace(today as never) as unknown as [string, JobRow[]][];
  const setupDone = profile.target_roles.length > 0;
  const ready = await sql`select id, title, company, location, url, letter_md from jobs
                          where status = 'saved' and cv_md <> '' order by updated_at desc`;
  const interviews = await sql`select id, title, company from jobs where status = 'interview' order by updated_at desc`;
  const [counts] = await sql`select
      count(*) filter (where status in ('applied','interview','offer','rejected') and applied_on >= current_date - 6) as week,
      count(*) filter (where status = 'interview') as interviews,
      count(*) filter (where status in ('applied','interview','offer','rejected')) as total
    from jobs`;
  const seen = await getSetting<string | null>("agent_last_seen", null);
  const connected = Boolean(seen && Date.now() - new Date(seen).getTime() < 14 * 864e5);
  const brief = setupDone ? await loadBrief() : "";
  const link = setupDone ? `${siteUrl()}/brief/${await briefToken()}` : "";
  const date = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" });

  return (
    <Page eyebrow={date} title={greeting(profile.name)}
      sub={setupDone ? (
        <>
          {ready.length > 0 ? <><b className="font-semibold text-ink">{ready.length} ready to send</b> · </> : null}
          {today.length} new today · {Number(counts.week)} applied this week
          {Number(counts.interviews) > 0 && <> · <span className="font-semibold text-sun-ink">{Number(counts.interviews)} interview{Number(counts.interviews) === 1 ? "" : "s"}</span></>}
        </>
      ) : "Let's get your first list ready."}>
      {!setupDone ? (
        <div className="card mt-6 p-6">
          <p className="display text-xl">Two steps to your first list</p>
          <ol className="mt-4 space-y-3 text-sm">
            <li className="flex gap-3"><Num n={1} /><span><Link className="link" href="/profile">Add your profile</Link>: paste what your AI wrote about you.</span></li>
            <li className="flex gap-3"><Num n={2} /><span><Link className="link" href="/settings#search">Run the first search</Link>. After that it runs by itself every morning.</span></li>
          </ol>
          <p className="mt-5 text-sm text-muted">Not sure everything's connected? <Link className="link" href="/setup">Check your setup</Link>.</p>
        </div>
      ) : (
        <>
          <Session brief={brief} link={link} connected={connected} />
          {interviews.length > 0 && (
            <section className="mt-10">
              <h2 className="eyebrow">Interview coming up</h2>
              <div className="mt-3 space-y-3">{interviews.map((j) => (
                <div key={j.id} className="card flex flex-wrap items-center justify-between gap-3 p-5">
                  <div><p className="font-semibold">{j.title}</p><p className="text-sm text-muted">{j.company}</p></div>
                  <Link href={`/job/${encodeURIComponent(j.id)}/interview`} className="btn-primary">Prepare</Link>
                </div>
              ))}</div>
            </section>
          )}
          {ready.length > 0 && (
            <section className="mt-10">
              <h2 className="eyebrow">Ready to apply · {ready.length}</h2>
              <div className="mt-3 space-y-3">{ready.map((j) => <ReadyCard key={j.id} job={j as never} />)}</div>
            </section>
          )}
          <section className="mt-10">
            <div className="flex items-baseline justify-between">
              <h2 className="display text-2xl">Today's jobs</h2>
              <Link href="/jobs" className="tap text-sm text-muted hover:text-ink">all open jobs →</Link>
            </div>
            <p className="mt-1 text-sm text-muted">
              {today.length === 0
                ? <>Nothing new yet. The search runs every morning; you can also <Link className="link" href="/settings#search">run it now</Link>.</>
                : <>Your {today.length} best, by place. Scams and training schemes are already gone.</>}
            </p>
            {groups.map(([place, jobs]) => (
              <div key={place} className="mt-6">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><span className="h-2 w-2 rounded-full bg-accent" />{place}</h3>
                <div className="space-y-3">{jobs.map((j) => <JobCard key={j.id} job={j} />)}</div>
              </div>
            ))}
          </section>
          <SearchHealth />
          <AddJob />
        </>
      )}
    </Page>
  );
}

const Num = ({ n }: { n: number }) => (
  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-white">{n}</span>
);

function NoDb() {
  return (
    <main className="mx-auto max-w-xl px-6 py-20">
      <p className="eyebrow">Almost there</p>
      <h1 className="display mt-1 text-4xl">Connect a database</h1>
      <p className="mt-4 text-muted">
        This site isn't connected to a database yet. In Vercel, open the project, then Storage, Connect Database,
        Supabase (free), then Redeploy. The walkthrough shows each click.
      </p>
    </main>
  );
}
