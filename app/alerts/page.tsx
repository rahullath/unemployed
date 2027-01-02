import { Page } from "@/components/Page";
import { CopyButton } from "@/components/CopyButton";
import { getSetting, getProfile } from "@/lib/db";
import { boardsFor, type Board, type Nation } from "@/lib/boards";
import { nationFor } from "@/lib/geo";
import { markAlert } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function Alerts() {
  const p = await getProfile();
  const done = new Set(await getSetting<string[]>("alerts_done", []));
  const nation = (await nationFor(p.home_postcode)) as Nation | null;
  const words = [...p.target_roles.flatMap((r) => [r.name, ...r.keywords]), p.cv_markdown.slice(0, 3000)].join(" ");
  const { top, rest } = boardsFor(nation, words);
  const roles = p.target_roles.map((r) => r.name);
  return (
    <Page eyebrow="Job alerts" title="Let the boards come to you"
      sub="Your site searches a few boards by itself, but job sites block bots now and then, and many public-sector boards can't be searched at all. Email alerts never break: your AI reads them each session and adds the jobs here.">
      <section className="card mt-6 p-5 text-sm">
        <p className="font-semibold">For every alert</p>
        <ul className="mt-2 space-y-1.5 text-muted">
          <li>• Sign up with <b className="text-ink">the Gmail your AI can read</b>{p.email && <> ({p.email})</>}.</li>
          <li>• Choose <b className="text-ink">daily</b> emails, your postcode{p.home_postcode && <> ({p.home_postcode})</>}, and {p.max_distance_miles} miles.</li>
          <li>• One alert per job title. Your titles:</li>
        </ul>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {roles.length ? roles.map((r) => <CopyButton key={r} text={r} label={r} className="chip min-h-11 bg-white px-4 text-sm text-ink hover:ring-ink/30 sm:min-h-0 sm:px-2.5 sm:text-xs" />)
            : <span className="text-muted">add your target roles on the Profile page first</span>}
        </div>
        <p className="mt-4 text-muted">About 5 minutes per board. Do the first three today, the rest over the week.</p>
      </section>

      <h2 className="display mt-10 text-2xl">Picked for you</h2>
      <p className="mt-1 text-sm text-muted">{nation ? `For ${nation} and` : "Based on"} the jobs you're after. {done.size} set up so far.</p>
      <div className="mt-4 space-y-3">{top.map((b) => <Row key={b.id} b={b} done={done.has(b.id)} />)}</div>
      {rest.length > 0 && (
        <details className="mt-8">
          <summary className="text-sm font-medium text-muted hover:text-ink">More boards ({rest.length}) →</summary>
          <div className="mt-4 space-y-3">{rest.map((b) => <Row key={b.id} b={b} done={done.has(b.id)} />)}</div>
        </details>
      )}
      <p className="mt-10 text-sm text-muted">
        Know a good board that's missing, or live outside the UK? Boards are listed in <code className="rounded bg-white px-1">lib/boards.ts</code>.
        Add yours and send it back to the project (CONTRIBUTING.md explains how).
      </p>
    </Page>
  );
}

function Row({ b, done }: { b: Board; done: boolean }) {
  return (
    <article className={`card flex gap-4 p-4 ${done ? "opacity-60" : ""}`}>
      <form action={markAlert.bind(null, b.id, !done)}>
        <button title={done ? "Mark as not set up" : "Mark as set up"}
          className={`mt-0.5 tap grid h-6 w-6 place-items-center rounded-full border-2 transition ${done ? "border-mint-ink bg-mint-ink text-white" : "border-line hover:border-accent"}`}>
          {done && <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M5 12.5 10 17 19 7" /></svg>}
        </button>
      </form>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <a href={b.url} target="_blank" rel="noreferrer" className="tap font-semibold hover:underline">{b.name} ↗</a>
          {b.searched && <span className="chip">backup for the site's own search</span>}
        </div>
        <p className="mt-1 text-sm text-muted">{b.what}</p>
        <p className="mt-2 text-sm"><span className="font-medium">How:</span> {b.how}</p>
      </div>
    </article>
  );
}
