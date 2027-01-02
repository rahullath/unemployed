import Link from "next/link";
import { setStatus } from "@/app/actions";
import { niceSalary, shortPlace } from "@/lib/md";
import { ReportJob } from "@/components/Support";

export type JobRow = {
  id: string; title: string; company: string; location: string; url: string; salary_text: string; source: string;
  distance_miles: number | null; score: number; reasons: string[]; closes: string | Date | null; status: string;
  applied_on?: string | Date | null; excluded?: string | null;
};

export const SOURCE = { nhs: "NHS Jobs", linkedin: "LinkedIn", adzuna: "Adzuna", reed: "Reed", alert: "Job alert", self: "Added by you" } as Record<string, string>;
export const day = (d: string | Date | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";

const STATUS_STYLE: Record<string, string> = {
  applied: "bg-sky text-sky-ink",
  interview: "bg-sun text-sun-ink",
  offer: "bg-mint text-mint-ink",
  rejected: "bg-rose text-rose-ink",
  saved: "bg-accent-soft text-accent",
  closed: "bg-paper text-muted",
  hidden: "bg-paper text-muted",
  new: "bg-paper text-muted",
};
export function StatusPill({ status }: { status: string }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[status] || STATUS_STYLE.new}`}>{status}</span>;
}

export function Fit({ score }: { score: number }) {
  const [label, cls] = score >= 70 ? ["great fit", "bg-mint text-mint-ink"] : score >= 50 ? ["good fit", "bg-sky text-sky-ink"] : ["worth a look", "bg-paper text-muted"];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`} title={`Fit score ${score}`}>
      {label} <span className="font-normal opacity-70">{score}</span>
    </span>
  );
}

function closingSoon(d: JobRow["closes"]) {
  if (!d) return false;
  const days = (new Date(d).getTime() - Date.now()) / 864e5;
  return days >= -1 && days <= 4;
}

export function JobCard({ job, compact = false }: { job: JobRow; compact?: boolean }) {
  const act = (status: string) => setStatus.bind(null, job.id, status);
  const href = `/job/${encodeURIComponent(job.id)}`;
  return (
    <article className="card group p-5 transition hover:-translate-y-px">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={href} className="tap text-[17px] font-semibold leading-snug decoration-accent/40 underline-offset-4 hover:underline">
            {job.title}
          </Link>
          <p className="mt-1 text-sm text-muted">
            {job.company} · {shortPlace(job.location)}
            {job.distance_miles != null && <> · {Math.round(job.distance_miles)} mi</>}
          </p>
        </div>
        <Fit score={job.score} />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {job.salary_text && <span className="chip bg-white font-medium text-ink">{niceSalary(job.salary_text)}</span>}
        {job.closes && (
          <span className={`chip ${closingSoon(job.closes) ? "bg-accent-soft text-accent ring-accent/20" : ""}`}>closes {day(job.closes)}</span>
        )}
        {!compact && job.reasons.slice(0, 3).map((r) => <span key={r} className="chip">{r}</span>)}
        <span className="chip">{SOURCE[job.source] || job.source}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {job.url && <a href={job.url} target="_blank" rel="noreferrer" className="btn-primary">Open advert ↗</a>}
        <Link href={href} className="btn-ghost">CV + letter</Link>
        {!["applied", "interview", "offer"].includes(job.status) && (
          <form action={act("applied")}><button className="btn-ghost">I applied</button></form>
        )}
        <span className="ml-auto flex flex-wrap justify-end">
          <ReportJob title={job.title} company={job.company} url={job.url} />
          {job.status === "new" && (
            <form action={act("hidden")}><button className="btn-quiet" title="Hide this job">Not for me</button></form>
          )}
        </span>
      </div>
    </article>
  );
}
