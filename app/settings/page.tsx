import { Nav } from "@/components/Nav";
import { getSetting } from "@/lib/db";
import type { Report } from "@/lib/daily";
import { runNow, saveKeys, sendTestEmail, newBriefLink } from "@/app/actions";
import { briefToken } from "@/lib/briefdata";
import { CopyButton } from "@/components/CopyButton";

export const dynamic = "force-dynamic";

const mask = (v?: string) => (v ? `saved (…${v.slice(-4)})` : "not set");

export default async function Settings() {
  const keys = await getSetting<Record<string, string>>("keys", {});
  const run = await getSetting<Report | null>("last_run", null);
  const err = await getSetting<{ at: string; message: string } | null>("last_error", null);
  const test = await getSetting<{ at: string; result: string } | null>("last_test_email", null);
  const host = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  const link = `${host}/brief/${await briefToken()}`;
  const gmail = await getSetting<string | null>("gmail_checked_until", null);
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl space-y-8 px-4 py-6">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Your brief link</h2>
          <p className="text-sm text-muted">
            For chatbots that can open links. Anyone with this link can read your brief (your jobs, applications and CV), so
            keep it to your chatbot. Gmail last checked: {gmail || "never"}.
          </p>
          <p className="break-all rounded-lg bg-paper p-2 font-mono text-xs">{link}</p>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={link} label="Copy link" />
            <form action={newBriefLink}><button className="btn-quiet">Make a new link (the old one stops working)</button></form>
          </div>
        </section>

        <form action={saveKeys} className="card space-y-4 p-5">
          <div>
            <h2 className="font-semibold">Job board keys</h2>
            <p className="mt-1 text-sm text-muted">Stored only in your own database. Leave a box empty to keep what's saved; type a single - to remove it.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <K name="adzuna_id" label="Adzuna app ID — recommended" status={mask(keys.adzuna_id)} />
            <K name="adzuna_key" label="Adzuna app key" status={mask(keys.adzuna_key)} />
          </div>
          <K name="reed_key" label="Reed key — optional, ranked lower (lots of agency and training adverts)" status={mask(keys.reed_key)} />
          <details className="rounded-lg bg-paper p-3 text-sm">
            <summary className="cursor-pointer text-muted">Optional: also email me the list each morning</summary>
            <p className="mb-2 mt-2 text-muted">Needs a free Resend account made with the same email as your profile. Most people don't need this.</p>
            <K name="resend_key" label="Resend key" status={mask(keys.resend_key)} />
          </details>
          <button className="btn-primary">Save keys</button>
        </form>

        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Search</h2>
          <p className="text-sm text-muted">Runs by itself every morning at about 6am, so the list is ready when you start your session. Run it now to see results straight away.</p>
          <div className="flex flex-wrap gap-2">
            <form action={runNow}><input type="hidden" name="send" value="0" /><button className="btn-primary">Run search now</button></form>
            {keys.resend_key && <form action={runNow}><input type="hidden" name="send" value="1" /><button className="btn-ghost">Run and email me</button></form>}
            {keys.resend_key && <form action={sendTestEmail}><button className="btn-ghost">Send a test email</button></form>}
          </div>
          {test && <p className="text-sm text-muted">Test email: {test.result}</p>}
          {err && (!run || err.at > run.started) && <p className="text-sm text-warn">Last run stopped: {err.message}</p>}
          {run && (
            <div className="rounded-lg bg-paper p-3 text-sm">
              <p className="font-medium">Last run, {new Date(run.started).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
              <p className="mt-1 text-muted">
                {run.found} found · {run.new} new · {run.kept} kept · {run.picked} picked · email {run.email}
              </p>
              <ul className="mt-2 space-y-0.5 text-muted">
                {Object.entries(run.per_source).map(([s, v]) => (
                  <li key={s}>{s}: {v.found}{v.error && <span className="text-warn"> — {v.error}</span>}</li>
                ))}
              </ul>
              {Object.keys(run.excluded).length > 0 && (
                <p className="mt-2 text-muted">
                  Filtered: {Object.entries(run.excluded).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(" · ")}
                </p>
              )}
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function K({ name, label, status }: { name: string; label: string; status: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type="password" autoComplete="off" className="field" placeholder={status} />
    </div>
  );
}
