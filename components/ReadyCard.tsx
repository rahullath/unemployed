import Link from "next/link";
import { setStatus } from "@/app/actions";
import { CopyButton } from "@/components/CopyButton";
import { shortPlace } from "@/lib/md";

export function ReadyCard({ job }: { job: { id: string; title: string; company: string; location: string; url: string; letter_md: string } }) {
  const id = encodeURIComponent(job.id);
  return (
    <article className="card border-accent/30 p-4">
      <p className="font-semibold leading-snug">{job.title}</p>
      <p className="mt-0.5 text-sm text-muted">{job.company} · {shortPlace(job.location)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={job.url} target="_blank" rel="noreferrer" className="btn-primary">Open advert</a>
        <Link href={`/job/${id}/print?doc=cv`} target="_blank" className="btn-ghost">CV PDF</Link>
        {job.letter_md && <CopyButton text={job.letter_md} label="Copy letter" />}
        <Link href={`/job/${id}`} className="btn-ghost">Form answers</Link>
        <form action={setStatus.bind(null, job.id, "applied")} className="ml-auto"><button className="btn-ghost">I applied ✓</button></form>
      </div>
    </article>
  );
}
