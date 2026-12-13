import Link from "next/link";
import { setStatus } from "@/app/actions";
import { CopyButton } from "@/components/CopyButton";
import { shortPlace } from "@/lib/md";

export function ReadyCard({ job }: { job: { id: string; title: string; company: string; location: string; url: string; letter_md: string } }) {
  const id = encodeURIComponent(job.id);
  return (
    <article className="card relative overflow-hidden p-5">
      <span className="absolute inset-y-0 left-0 w-1 bg-accent" aria-hidden />
      <p className="text-[17px] font-semibold leading-snug">{job.title}</p>
      <p className="mt-1 text-sm text-muted">{job.company} · {shortPlace(job.location)}</p>
      <ol className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        {job.url && <li><a href={job.url} target="_blank" rel="noreferrer" className="btn-primary">1 · Open advert ↗</a></li>}
        <li><Link href={`/job/${id}/print?doc=cv`} target="_blank" className="btn-ghost">2 · CV as PDF</Link></li>
        {job.letter_md && <li><CopyButton text={job.letter_md} label="3 · Copy letter" /></li>}
        <li><Link href={`/job/${id}`} className="btn-quiet">Form answers</Link></li>
        <li className="ml-auto"><form action={setStatus.bind(null, job.id, "applied")}><button className="btn-accent">I applied ✓</button></form></li>
      </ol>
    </article>
  );
}
