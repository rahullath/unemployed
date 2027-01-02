import Link from "next/link";
import { ShareApp } from "@/components/ShareApp";
import { Page } from "@/components/Page";
import { WeekCard } from "@/components/WeekCard";
import { CopyButton } from "@/components/CopyButton";
import { StatusPill } from "@/components/JobCard";
import { sql, getProfile } from "@/lib/db";
import { markFollowedUp, setStatus } from "@/app/actions";
import { QUIET_DAYS, daysQuiet, followUp, noReply, tally } from "@/lib/followup";

export const dynamic = "force-dynamic";
const NEXT = ["applied", "interview", "offer", "rejected", "closed"];
const short = (d: string | Date) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default async function Applied() {
  const jobs = await sql`select id, title, company, url, status, applied_on, closes, followed_up_on from jobs
                         where status in ('applied','interview','offer','rejected') order by applied_on desc nulls last, updated_at desc`;
  const { name } = await getProfile();
  const rows = jobs as unknown as { id: string; title: string; company: string; status: string; applied_on: Date | null; closes: Date | null; followed_up_on: Date | null }[];
  const count = (s: string) => rows.filter((j) => j.status === s).length;
  const silent = rows.filter((j) => noReply(j)).length;
  return (
    <Page eyebrow="Applied" title="Your applications" sub="Your AI updates these from your email. Tap a status to change it yourself.">
        <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {([["sent", rows.length, "bg-white"], ["no reply", silent, "bg-paper"], ["interviews", count("interview"), "bg-sun"], ["offers", count("offer"), "bg-mint"], ["no", count("rejected"), "bg-rose/60"]] as const).map(([k, n, bg]) => (
            <div key={k} className={`rounded-2xl border border-line/70 px-1 py-3 text-center ${bg}`}>
              <p className="display text-2xl">{n}</p><p className="text-xs text-muted">{k}</p>
            </div>
          ))}
        </div>
        {silent > 0 && <p className="mt-3 text-sm text-muted">“No reply” means {QUIET_DAYS / 7} weeks of silence since you applied, or since the advert closed if that was later. One short message is worth sending. After that, it's them, not you.</p>}
        <div className="mt-6 space-y-2">
          {rows.map((j) => {
            const quiet = noReply(j);
            const msg = quiet ? followUp(name, j) : null;
            return (
              <div key={j.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><Link href={`/job/${encodeURIComponent(j.id)}`} className="tap font-medium hover:underline">{j.title}</Link><StatusPill status={quiet ? "no reply" : j.status} /></div>
                    <p className="text-sm text-muted">
                      {j.company}{j.applied_on && <> · {short(j.applied_on)}</>}
                      {quiet && <> · {daysQuiet(j)} days quiet</>}{quiet && j.followed_up_on && <> · chased {short(j.followed_up_on)}</>}
                    </p>
                  </div>
                  <div className="grid w-full grid-cols-3 gap-1 rounded-2xl bg-paper p-1 sm:flex sm:w-auto sm:rounded-full">
                    {NEXT.map((s) => (
                      <form key={s} action={setStatus.bind(null, j.id, s)}>
                        <button aria-pressed={j.status === s} className={`min-h-11 w-full rounded-xl px-2.5 text-sm transition sm:min-h-0 sm:w-auto sm:rounded-full sm:py-1 sm:text-xs ${j.status === s ? "bg-ink text-white" : "text-muted hover:bg-white hover:text-ink"}`}>{s}</button>
                      </form>
                    ))}
                  </div>
                </div>
                {j.status === "interview" && <Link href={`/job/${encodeURIComponent(j.id)}/interview`} className="btn-primary mt-3">Prepare for the interview</Link>}
                {msg && !j.followed_up_on && (
                  <details className="mt-3 text-sm">
                    <summary className="font-medium text-accent">Write a follow-up</summary>
                    <p className="mt-3 text-muted">Subject: {msg.subject}</p>
                    <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-paper p-4 font-sans">{msg.body}</pre>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <CopyButton text={msg.body} label="Copy message" className="btn-primary" />
                      <a className="btn-ghost" href={`mailto:?subject=${encodeURIComponent(msg.subject)}&body=${encodeURIComponent(msg.body)}`}>Open in email</a>
                      <form action={markFollowedUp.bind(null, j.id)}><button className="btn-ghost">I've sent it</button></form>
                    </div>
                  </details>
                )}
              </div>
            );
          })}
          {!rows.length && <p className="card p-6 text-center text-muted">Nothing yet. Press "I applied" on a job and it shows up here.</p>}
        </div>
        {rows.length > 0 && <WeekCard week={tally(rows, 7)} all={tally(rows, null)} />}
        <div className="mt-8"><ShareApp /></div>
    </Page>
  );
}
