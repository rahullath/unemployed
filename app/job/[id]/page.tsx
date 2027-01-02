import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Page";
import { Fit, StatusPill, SOURCE } from "@/components/JobCard";
import { CopyButton, DownloadButton } from "@/components/CopyButton";
import { sql, getSetting, getProfile } from "@/lib/db";
import { EMPTY_PROFILE, type Profile } from "@/lib/profile";
import { jobPack } from "@/lib/prompts";
import { saveJobDocs, setStatus, saveWholeAnswer } from "@/app/actions";
import { niceSalary, shortPlace } from "@/lib/md";
import { AdvertCheck } from "@/components/AdvertCheck";
import { ReportJob } from "@/components/Support";

export const dynamic = "force-dynamic";

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const [job] = await sql`select * from jobs where id = ${id}`;
  if (!job) notFound();
  const profile = await getProfile();
  const pack = jobPack(profile, job as never);
  const slug = `${job.company}-${job.title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60);
  return (
    <Page eyebrow={<Link href="/" className="tap inline-block hover:text-ink">← Today</Link>} title={job.title}
      sub={<>{job.company} · {shortPlace(job.location)}{job.salary_text && <> · {niceSalary(job.salary_text)}</>}</>}>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Fit score={job.score} /> <StatusPill status={job.status} />
          {(job.reasons as string[]).slice(0, 4).map((r) => <span key={r} className="chip">{r}</span>)}
          <span className="chip">{SOURCE[job.source] || job.source}</span>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {job.url && <a href={job.url} target="_blank" rel="noreferrer" className="btn-primary">Open advert ↗</a>}
          <form action={setStatus.bind(null, id, "applied")}><button className="btn-accent">{job.status === "applied" ? "Applied ✓" : "I applied"}</button></form>
          {["applied", "interview", "offer"].includes(job.status) && <Link href={`/job/${encodeURIComponent(id)}/interview`} className={job.status === "interview" ? "btn-primary" : "btn-ghost"}>Prepare for the interview</Link>}
          <ReportJob title={job.title} company={job.company} url={job.url} />
        </div>
        <AdvertCheck text={`${job.title}\n${job.description}`} />

        <p className="mt-10 text-sm text-muted">Your daily session writes these for you. Use this for a single job.</p>
        <section className="card mt-3 p-5">
          <h2 className="font-semibold">1 · Get a CV and letter from your AI</h2>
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
          <h2 className="font-semibold">2 · Paste back everything it wrote</h2>
          <p className="text-sm text-muted">One paste. It's split into CV, cover letter and form answers for you.</p>
          <textarea name="answer" rows={6} required className="field font-mono text-xs" placeholder="Paste the chatbot's whole answer here" />
          <button className="btn-primary">Split and save</button>
        </form>

        <form action={saveJobDocs.bind(null, id)} className="card mt-4 space-y-4 p-5">
          <h2 className="font-semibold">3 · Check, tweak, save as PDF</h2>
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
            <h2 className="eyebrow">The advert</h2>
            <p className="card mt-2 whitespace-pre-wrap p-5 text-sm leading-relaxed text-ink/80">{job.description}</p>
          </section>
        )}
    </Page>
  );
}
