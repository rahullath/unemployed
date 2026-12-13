import Link from "next/link";
import { setStatus } from "@/app/actions";
import { niceSalary, shortPlace } from "@/lib/md";

export type JobRow = {
  id: string; title: string; company: string; location: string; url: string; salary_text: string; source: string;
  distance_miles: number | null; score: number; reasons: string[]; closes: string | Date | null; status: string;
  applied_on?: string | Date | null; excluded?: string | null;
};

const SOURCE = { nhs: "NHS Jobs", linkedin: "LinkedIn", adzuna: "Adzuna", reed: "Reed" } as Record<string, string>;
const day = (d: string | Date | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";

export function JobCard({ job, compact = false }: { job: JobRow; compact?: boolean }) {
  const act = (status: string) => setStatus.bind(null, job.id, status);
  return (
    <article className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/job/${encodeURIComponent(job.id)}`} className="font-semibold leading-snug hover:text-accent">
            {job.title}
          </Link>
          <p className="mt-0.5 text-sm text-muted">
            {job.company} · {shortPlace(job.location)}
            {job.salary_text && <> · {niceSalary(job.salary_text)}</>}
          </p>
        </div>
        <span className="shrink-0 rounded-md bg-accent-soft px-2 py-1 text-sm font-semibold text-accent" title="Fit score">
          {job.score}
        </span>
      </div>
      {!compact && (
        <p className="mt-2 text-sm text-muted">
          {job.reasons.slice(0, 5).join(" · ")}
          {job.closes && <> · closes {day(job.closes)}</>} · {SOURCE[job.source] || job.source}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={job.url} target="_blank" rel="noreferrer" className="btn-primary">Open advert</a>
        <Link href={`/job/${encodeURIComponent(job.id)}`} className="btn-ghost">CV + letter</Link>
        {job.status !== "applied" && (
          <form action={act("applied")}><button className="btn-ghost">I applied</button></form>
        )}
        {job.status === "new" && (
          <form action={act("hidden")} className="ml-auto"><button className="btn-quiet px-2">Not for me</button></form>
        )}
      </div>
    </article>
  );
}
