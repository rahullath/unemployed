"use client";
import { useActionState } from "react";
import { addJob, type ApplyResult } from "@/app/actions";

/** For jobs found anywhere else: an alert email, a friend, a company website. */
export function AddJob() {
  const [state, action, pending] = useActionState(addJob, null as ApplyResult | null);
  return (
    <details className="card mt-8 px-5 py-4">
      <summary className="flex items-center justify-between text-sm font-medium">
        Found a job somewhere else? Add it <span className="text-lg leading-none text-muted">+</span>
      </summary>
      <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
        <input name="title" required placeholder="Job title" className="field" />
        <input name="company" required placeholder="Employer" className="field" />
        <input name="location" placeholder="Place (town or postcode)" className="field" />
        <input name="salary" placeholder="Pay, e.g. £26,000" className="field" />
        <input name="url" placeholder="Link to the advert" className="field sm:col-span-2" />
        <input name="closes" type="date" className="field" aria-label="Closing date" />
        <input name="from" placeholder="Where you saw it (optional)" className="field" />
        <textarea name="description" rows={3} placeholder="Paste the advert text, so your AI can tailor the CV" className="field sm:col-span-2" />
        <div className="flex items-center gap-3 sm:col-span-2">
          <button className="btn-primary" disabled={pending}>{pending ? "Adding…" : "Add job"}</button>
          {state?.lines.map((l) => <span key={l} className="text-sm text-mint-ink">✓ {l}</span>)}
          {state?.problems.map((p) => <span key={p} className="text-sm text-warn">{p}</span>)}
        </div>
      </form>
    </details>
  );
}
