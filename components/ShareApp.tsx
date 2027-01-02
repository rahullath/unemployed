"use client";
import { useEffect, useState } from "react";

/** The public guide, never this person's own site: their copy holds their CV and applications. */
export const PUBLIC_URL = "https://unemployed.weltschmerz.app/";
export const SHARE_TEXT =
  "Job hunting is grim at the moment. This is a free job search you set up for yourself: fresh jobs each morning, stale and fake adverts filtered out, and your own AI tailors each CV. No sign-up with anyone, your data stays yours.";

const enc = encodeURIComponent;

export function ShareApp({ compact = false }: { compact?: boolean }) {
  const [canShare, setCanShare] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);
  const msg = `${SHARE_TEXT}\n${PUBLIC_URL}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(msg); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  };
  return (
    <section className={compact ? "space-y-3" : "card space-y-3 p-5"}>
      <div>
        <h2 className="font-semibold">Know someone who's struggling to find a job?</h2>
        <p className="mt-1 text-sm text-muted">
          Send them the guide. They set up their own copy, so nothing of yours is shared: not your profile, jobs or applications.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {canShare && (
          <button type="button" className="btn-accent" onClick={() => navigator.share({ title: "unemployed: a free job search", text: SHARE_TEXT, url: PUBLIC_URL }).catch(() => {})}>
            Share…
          </button>
        )}
        <button type="button" className={canShare ? "btn-ghost" : "btn-accent"} onClick={copy}>{copied ? "Copied ✓" : "Copy message and link"}</button>
        <a className="btn-ghost" href={`https://wa.me/?text=${enc(msg)}`} target="_blank" rel="noopener">WhatsApp</a>
        <a className="btn-ghost" href={`mailto:?subject=${enc("A free job search that might help")}&body=${enc(msg)}`}>Email</a>
      </div>
    </section>
  );
}
