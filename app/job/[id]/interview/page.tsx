import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Page";
import { Practice } from "@/components/Practice";
import { CopyButton, DownloadButton } from "@/components/CopyButton";
import { sql, getProfile } from "@/lib/db";
import { interviewPack, likelyQuestions } from "@/lib/interview";

export const dynamic = "force-dynamic";

export default async function Interview({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const [job] = await sql`select id, title, company, location, description, cv_md, notes, url from jobs where id = ${id}`;
  if (!job) notFound();
  const profile = await getProfile();
  const questions = likelyQuestions(profile, job as never);
  const pack = interviewPack(profile, job as never);
  return (
    <Page eyebrow={<Link href={`/job/${encodeURIComponent(id)}`} className="tap inline-block hover:text-ink">← {job.title}</Link>}
      title="Get ready for the interview" sub={`${job.title} · ${job.company}`}>
      <h2 className="display mt-8 text-2xl">Practise against the clock</h2>
      <p className="mt-1 text-sm text-muted">
        Questions this advert makes likely, with one of your own stories for each. Recorded and AI interviews usually work like this: a question, a moment to think, then a timer.
      </p>
      <Practice questions={questions.map((q) => ({ q: q.q, tip: q.tip, story: q.story && { title: q.story.title, what: q.story.what, result: q.story.result } }))} />
      {!profile.stories.length && <p className="mt-3 text-sm text-muted">There are no stories in your <Link className="link" href="/profile">profile</Link> yet. Tell your AI “dig” in your next session and they'll show up here.</p>}

      <section className="card mt-8 p-5">
        <h2 className="font-semibold">Do a full mock interview with your AI</h2>
        <p className="mt-1 text-sm text-muted">Paste this into the AI you use. It has the advert, the CV you sent and your stories, and it asks one question at a time. Voice mode works well for this.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <CopyButton text={pack} label="Copy the mock interview" className="btn-primary" />
          <DownloadButton text={pack} filename="mock-interview.md" label="Download as file" />
        </div>
      </section>

      <section className="mt-8 text-sm">
        <h2 className="font-semibold">If it's with an AI</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted">
          <li>Ask beforehand how long each answer can be, whether you can redo one, and whether a person watches it.</li>
          <li>If a disability or condition makes that format harder, ask for another one. In the UK, employers have to make reasonable adjustments.</li>
          <li>Use the advert's own words where they're true. Look at the camera, and have your stories on paper beside you.</li>
        </ul>
      </section>
    </Page>
  );
}
