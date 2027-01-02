import Link from "next/link";
import { Page } from "@/components/Page";
import { InstallButton } from "@/components/Install";
import { hasDb, sql, getSetting, getProfile } from "@/lib/db";
import { parseProfile } from "@/lib/profile";
import { siteUrl } from "@/lib/briefdata";
import type { Report } from "@/lib/daily";

export const dynamic = "force-dynamic";

type Check = { ok: boolean | "optional"; title: string; detail: string; fix?: React.ReactNode };

export default async function Setup() {
  const checks: Check[] = [];
  let tables = false;
  try {
    if (hasDb) { await sql`select 1 from settings limit 1`; await sql`select role from jobs limit 1`; await sql`select followed_up_on from jobs limit 1`; tables = true; }
  } catch { /* shown below */ }
  checks.push({ ok: true, title: "Password", detail: "You're signed in, so APP_PASSWORD is set." });
  checks.push({ ok: hasDb && tables, title: "Database", detail: hasDb ? (tables ? "Connected, tables ready." : "Connected, but the tables are missing.") : "Not connected.",
    fix: hasDb ? "In Vercel: Deployments → the latest one → ⋯ → Redeploy. Building creates the tables." : "In Vercel: Storage → Connect Database → Supabase → Connect, then Redeploy." });
  checks.push({ ok: Boolean(process.env.CRON_SECRET), title: "Daily search switch", detail: process.env.CRON_SECRET ? "CRON_SECRET is set, so the search runs every morning." : "CRON_SECRET is missing, so the morning search can't start.",
    fix: "In Vercel: Settings → Environment Variables → add CRON_SECRET (any long random text) → Redeploy." });
  checks.push({ ok: Boolean(siteUrl()), title: "Site address", detail: siteUrl() || "Unknown, so links to your brief and AI address won't work.",
    fix: "Add SITE_URL (e.g. https://your-site.vercel.app) in Vercel's Environment Variables, then Redeploy." });

  if (hasDb && tables) {
    const p = await getProfile();
    const { warnings } = parseProfile(p);
    const serious = warnings.filter((w) => !/stories/i.test(w));
    checks.push({ ok: serious.length ? false : warnings.length ? "optional" : true, title: "Profile", detail: warnings.length ? warnings.join(" ") : `${p.target_roles.length} target roles, ${p.stories.length} stories, CV saved.`,
      fix: <>Fill the gaps on <Link className="link" href="/profile">Profile</Link>, or tell your AI “dig” in your next session.</> });
    const run = await getSetting<Report | null>("last_run", null);
    const fresh = run && Date.now() - new Date(run.started).getTime() < 36 * 36e5;
    const failing = run ? Object.entries(run.per_source).filter(([, v]) => v.error && !v.error.startsWith("skipped")).map(([k]) => k) : [];
    checks.push({ ok: Boolean(fresh) && failing.length < 2, title: "Morning search",
      detail: run ? `Last ran ${new Date(run.started).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}: ${run.found} found, ${run.kept} kept.${failing.length ? ` Failed: ${failing.join(", ")}.` : ""}` : "Hasn't run yet.",
      fix: <><Link className="link" href="/settings#search">Run it now</Link>. If a board keeps failing, <Link className="link" href="/alerts">set up job alerts</Link> for it.</> });
    const keys = await getSetting<Record<string, string>>("keys", {});
    checks.push({ ok: keys.adzuna_key ? true : "optional", title: "Adzuna key", detail: keys.adzuna_key ? "Saved: Adzuna adds thousands of UK jobs." : "Not set. Optional, but it roughly doubles the jobs found.",
      fix: <>Free at developer.adzuna.com, then paste both parts in <Link className="link" href="/settings">Settings</Link>.</> });
    const seen = await getSetting<string | null>("agent_last_seen", null);
    const briefSeen = await getSetting<string | null>("brief_last_seen", null);
    checks.push({ ok: seen || briefSeen ? true : "optional", title: "Your AI",
      detail: seen ? `Connected directly, last used ${new Date(seen).toLocaleDateString("en-GB")}.` : briefSeen ? "Reading your brief by link." : "Not connected. Copy and paste on the Today page works fine.",
      fix: <><Link className="link" href="/connect">Connect your AI</Link> to skip the copying.</> });
    const alerts = await getSetting<string[]>("alerts_done", []);
    checks.push({ ok: alerts.length >= 3 ? true : "optional", title: "Job alerts", detail: `${alerts.length} set up.`,
      fix: <><Link className="link" href="/alerts">Set up 3 or more</Link> so you still get jobs on days the bots are blocked.</> });
  }

  const bad = checks.filter((c) => c.ok === false).length;
  return (
    <Page eyebrow="Setup check" title={bad ? `${bad} thing${bad === 1 ? "" : "s"} to fix` : "All good"}
      sub={bad ? "Each one says exactly what to click. Your AI can walk you through any of them: paste this page into it." : "Everything that matters works. Optional items make it better."}>
      <div className="card mt-6 divide-y divide-line/70">
        {checks.map((c) => (
          <div key={c.title} className="flex gap-4 p-4">
            <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${c.ok === true ? "bg-mint text-mint-ink" : c.ok === "optional" ? "bg-paper text-muted ring-1 ring-line" : "bg-rose text-rose-ink"}`}>
              {c.ok === true ? "✓" : c.ok === "optional" ? "·" : "!"}
            </span>
            <div className="min-w-0 text-sm">
              <p className="font-semibold">{c.title}</p>
              <p className="mt-0.5 text-muted">{c.detail}</p>
              {c.ok !== true && c.fix && <p className="mt-1.5">{c.fix}</p>}
            </div>
          </div>
        ))}
      </div>

      <section id="install" className="card mt-10 scroll-mt-20 p-5">
        <h2 className="display text-2xl">Put it on your home screen</h2>
        <p className="mt-1 text-sm text-muted">It opens full screen, like an app. Nothing to download from an app store.</p>
        <div className="mt-4"><InstallButton /></div>
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-paper p-4"><p className="font-semibold">iPhone / iPad</p><p className="mt-1 text-muted">Open this site in <b>Safari</b> → tap Share (the square with an arrow) → <b>Add to Home Screen</b> → Add.</p></div>
          <div className="rounded-xl bg-paper p-4"><p className="font-semibold">Android</p><p className="mt-1 text-muted">Open it in <b>Chrome</b> → tap ⋮ → <b>Add to Home screen</b> (or Install app) → Install.</p></div>
        </div>
      </section>
    </Page>
  );
}
