import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { CopyButton, DownloadButton } from "@/components/CopyButton";
import { sql, getSetting } from "@/lib/db";
import { EMPTY_PROFILE, type Profile } from "@/lib/profile";
import { jobPack } from "@/lib/prompts";
import { saveJobDocs, setStatus, saveWholeAnswer } from "@/app/actions";
import { niceSalary, shortPlace } from "@/lib/md";

export const dynamic = "force-dynamic";

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const [job] = await sql`select * from jobs where id = ${id}`;
  if (!job) notFound();
  const profile = await getSetting<Profile>("profile", EMPTY_PROFILE);
  const pack = jobPack(profile, job as never);
  const slug = `${job.company}-${job.title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60);
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <p className="text-sm text-muted"><Link href="/" className="hover:text-ink">← Today</Link></p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{job.title}</h1>
        <p className="text-muted">{job.company} · {shortPlace(job.location)}{job.salary_text && <> · {niceSalary(job.salary_text)}</>}</p>
        <p className="mt-2 text-sm text-muted">{(job.reasons as string[]).join(" · ")}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={job.url} target="_blank" rel="noreferrer" className="btn-primary">Open advert</a>
          <form action={setStatus.bind(null, id, "applied")}><button className="btn-ghost">{job.status === "applied" ? "Applied ✓" : "I applied"}</button></form>
        </div>

        <section className="card mt-8 p-5">
          <h2 className="font-semibold">1. Get your CV and letter from your chatbot</h2>
          <p className="mt-1 text-sm text-muted">
            Copy this and paste it into ChatGPT, Claude, Gemini or whatever you use. It has your CV, your voice and this job in it.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyButton text={pack} label="Copy prompt" className="btn-primary" />
            <DownloadButton text={pack} filename={`${slug}-prompt.md`} label="Download as file" />
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-muted">See what it says</summary>
            <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-paper p-3 text-xs">{pack}</pre>
          </details>
        </section>

        <form action={saveWholeAnswer.bind(null, id)} className="card mt-4 space-y-3 p-5">
          <h2 className="font-semibold">2. Paste back everything it wrote</h2>
          <p className="text-sm text-muted">One paste. It's split into CV, cover letter and form answers for you.</p>
          <textarea name="answer" rows={6} required className="field font-mono text-xs" placeholder="Paste the chatbot's whole answer here" />
          <button className="btn-primary">Split and save</button>
        </form>

        <form action={saveJobDocs.bind(null, id)} className="card mt-4 space-y-4 p-5">
          <h2 className="font-semibold">3. Check, tweak, save as PDF</h2>
          <div>
            <label className="label" htmlFor="cv_md">CV</label>
            <textarea id="cv_md" name="cv_md" rows={10} defaultValue={job.cv_md} className="field font-mono text-xs" placeholder="Paste the CV part here" />
          </div>
          <div>
            <label className="label" htmlFor="letter_md">Cover letter</label>
            <textarea id="letter_md" name="letter_md" rows={8} defaultValue={job.letter_md} className="field font-mono text-xs" placeholder="Paste the cover letter here" />
          </div>
          <div>
            <label className="label" htmlFor="notes">Notes and form answers</label>
            <textarea id="notes" name="notes" rows={4} defaultValue={job.notes} className="field text-sm" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary">Save</button>
            {job.cv_md && <Link className="btn-ghost" href={`/job/${encodeURIComponent(id)}/print?doc=cv`} target="_blank">CV as PDF</Link>}
            {job.letter_md && <Link className="btn-ghost" href={`/job/${encodeURIComponent(id)}/print?doc=letter`} target="_blank">Letter as PDF</Link>}
          </div>
        </form>

        {job.description && (
          <section className="mt-8">
            <h2 className="label">Advert</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{job.description}</p>
          </section>
        )}
      </main>
    </>
  );
}
