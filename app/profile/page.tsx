import { Page } from "@/components/Page";
import { CopyButton } from "@/components/CopyButton";
import { ImportProfile } from "@/components/ImportProfile";
import { getSetting, getProfile } from "@/lib/db";
import { EMPTY_PROFILE, type Profile } from "@/lib/profile";
import { categoryPack } from "@/lib/prompts";
import { saveProfileFields } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const p = await getProfile();
  const roles = p.target_roles.map((r) => `${r.name}${r.keywords.length ? ": " + r.keywords.join(", ") : ""}`).join("\n");
  const kit: [string, string][] = [
    ["Full name", p.name], ["Email", p.email], ["Phone", p.phone], ["Postcode", p.home_postcode],
    ["Right to work", p.right_to_work], ...p.links.map((l, i) => [`Link ${i + 1}`, l] as [string, string]),
    ...Object.entries(p.form_answers),
  ].filter(([, v]) => v) as [string, string][];
  return (
    <Page eyebrow="Profile" title={p.name || "About you"} sub="Everything your AI uses to sell you. The more stories, the better the CVs.">
      <div className="mt-8 space-y-8">

        <section className="card p-5">
          <h2 className="font-semibold">Paste from your AI</h2>
          <p className="mb-3 mt-1 text-sm text-muted">
            Your setup guide ends with your AI writing a block of text about you. Paste all of it here. You can do this again any time; it replaces what's saved.
          </p>
          <ImportProfile />
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Your stories ({p.stories.length})</h2>
          <p className="mt-1 text-sm text-muted">
            Everything you've done that a CV can use. More stories, better CVs. To add more, start a session and tell your AI "dig".
          </p>
          {p.stories.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5 text-sm">
              {p.stories.map((st, i) => <li key={i} className="chip bg-white text-ink">{st.title || "Untitled"}{st.when && <span className="text-muted">· {st.when}</span>}</li>)}
            </ul>
          )}
        </section>

        {kit.length > 0 && (
          <section>
            <h2 className="font-semibold">Apply kit</h2>
            <p className="mb-3 mt-1 text-sm text-muted">One tap to copy anything a long application form asks for.</p>
            <div className="card divide-y divide-line">
              {kit.map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="label">{k}</p>
                    <p className="line-clamp-3 text-sm">{v}</p>
                  </div>
                  <CopyButton text={v} />
                </div>
              ))}
            </div>
          </section>
        )}

        {p.target_roles.length > 0 && (
          <section>
            <h2 className="font-semibold">Base CVs, one per kind of job</h2>
            <p className="mb-3 mt-1 text-sm text-muted">For quick applications. Copy the prompt into your AI; save the CV it writes as a PDF.</p>
            <div className="flex flex-wrap gap-2">
              {p.target_roles.map((r) => <CopyButton key={r.name} text={categoryPack(p, r.name)} label={`${r.name} CV prompt`} />)}
            </div>
          </section>
        )}

        <form action={saveProfileFields} className="card space-y-4 p-5">
          <h2 className="font-semibold">Edit by hand</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <F name="name" label="Name" v={p.name} />
            <F name="email" label="Email" v={p.email} />
            <F name="phone" label="Phone" v={p.phone} />
            <F name="home_postcode" label="Home postcode" v={p.home_postcode} />
            <F name="max_distance_miles" label="Furthest you'll travel (miles)" v={String(p.max_distance_miles)} />
            <F name="min_salary" label="Lowest yearly pay you'll take (£)" v={String(p.min_salary || "")} />
            <div>
              <label className="label" htmlFor="level">Level</label>
              <select id="level" name="level" defaultValue={p.level} className="field">
                <option value="entry">Entry (hide senior, lead, manager)</option>
                <option value="mid">Mid (hide head of, director)</option>
                <option value="senior">Senior (hide nothing)</option>
              </select>
            </div>
            <label className="flex items-center gap-2 pt-5 text-sm">
              <input type="checkbox" name="remote_ok" defaultChecked={p.remote_ok} className="h-4 w-4 accent-[#e4572e]" /> Remote jobs are fine
            </label>
          </div>
          <T name="target_roles" label="Jobs you want, one per line (name: other words for it)" v={roles} rows={4}
             ph={"Data analyst: reporting analyst, insight analyst\nData quality officer: information officer"} />
          <T name="skills" label="Skills you're confident in, comma separated" v={p.skills.join(", ")} rows={2} />
          <T name="familiar_with" label="Tools you've used a little or know about (listed as 'Also familiar with')" v={p.familiar_with.join(", ")} rows={2} />
          <T name="exclude_keywords" label="Never show jobs with these words in the title" v={p.exclude_keywords.join(", ")} rows={2} />
          <T name="voice_sample" label="Something you wrote (so letters sound like you)" v={p.voice_sample} rows={4} />
          <T name="cv_markdown" label="Your CV" v={p.cv_markdown} rows={10} mono />
          <button className="btn-primary">Save</button>
        </form>
      </div>
    </Page>
  );
}

function F({ name, label, v }: { name: string; label: string; v: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} defaultValue={v} className="field" />
    </div>
  );
}
function T({ name, label, v, rows, mono, ph }: { name: string; label: string; v: string; rows: number; mono?: boolean; ph?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <textarea id={name} name={name} defaultValue={v} rows={rows} placeholder={ph} className={`field ${mono ? "font-mono text-xs" : ""}`} />
    </div>
  );
}
