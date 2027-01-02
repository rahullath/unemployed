import Link from "next/link";
import { getSetting } from "@/lib/db";
import type { Health, Report } from "@/lib/daily";
import { SOURCE } from "@/components/JobCard";

const ago = (iso: string) => {
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 36e5);
  return h < 1 ? "just now" : h < 24 ? `${h}h ago` : `${Math.round(h / 24)} days ago`;
};

/** Always visible on Today: which boards worked, which didn't, and what to do about it. Bot searches break often. */
export async function SearchHealth() {
  const run = await getSetting<Report | null>("last_run", null);
  const health = await getSetting<Health>("source_health", {});
  const alerts = await getSetting<string[]>("alerts_done", []);
  const stale = !run || Date.now() - new Date(run.started).getTime() > 36 * 36e5;
  const broken = Object.entries(health).filter(([, h]) => !h.skipped && h.fails >= 2);
  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between">
        <h2 className="eyebrow">Search health</h2>
        <Link href="/settings#search" className="tap text-xs text-muted hover:text-ink">{run ? `ran ${ago(run.started)}` : "not run yet"} · details</Link>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {run && Object.entries(run.per_source).map(([k, v]) => {
          const skipped = v.error?.startsWith("skipped");
          const bad = v.error && !skipped;
          return (
            <span key={k} className={`chip bg-white ${bad ? "text-warn ring-warn/30" : ""}`} title={v.error || ""}>
              <span className={`h-1.5 w-1.5 rounded-full ${skipped ? "bg-line" : bad ? "bg-warn" : "bg-mint-ink"}`} />
              {SOURCE[k] || k} {skipped ? "· no key" : bad ? "· failed" : `· ${v.found}`}
            </span>
          );
        })}
        <Link href="/alerts" className="tap chip bg-white hover:text-ink">
          <span className={`h-1.5 w-1.5 rounded-full ${alerts.length ? "bg-mint-ink" : "bg-line"}`} />
          job alerts · {alerts.length ? `${alerts.length} set up` : "none yet"}
        </Link>
      </div>
      {(stale || broken.length > 0) && (
        <div className="mt-3 rounded-2xl border border-sun-ink/15 bg-sun/60 p-4 text-sm">
          <p className="font-medium text-sun-ink">
            {stale && !broken.length
              ? "The morning search hasn't run for a while."
              : `${broken.map(([k, h]) => `${SOURCE[k] || k} has failed ${h.fails} times in a row`).join("; ")}.`}
          </p>
          <p className="mt-1 text-ink/80">
            Job sites block bots from time to time, and that's fine. Two fixes, both in plain sight:
          </p>
          <ul className="mt-2 space-y-1 text-ink/80">
            <li>• <Link href="/alerts" className="link">Set up email job alerts</Link>: your AI reads them each session and adds the jobs here. Works even when every bot search is down.</li>
            <li>• If you've connected an AI that can edit code, ask it: <i>“A job board in my job search keeps failing. Read AGENTS.md and fix it.”</i></li>
            {stale && <li>• <Link href="/settings#search" className="link">Run the search now</Link> to see what's wrong.</li>}
          </ul>
        </div>
      )}
    </section>
  );
}
