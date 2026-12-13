"use client";
import { useActionState, useState } from "react";
import { applyFromChatbot, type ApplyResult } from "@/app/actions";

export function Session({ brief, link }: { brief: string; link: string }) {
  const [copied, setCopied] = useState<"" | "brief" | "link">("");
  const [state, action, pending] = useActionState(applyFromChatbot, null as ApplyResult | null);
  const copy = async (text: string, what: "brief" | "link") => {
    await navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(""), 1500);
  };
  return (
    <section className="card mt-5 overflow-hidden">
      <div className="border-b border-line p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Today's session · 20–30 minutes</p>
        <ol className="mt-3 space-y-4 text-sm">
          <li>
            <p className="font-medium">1. Give your chatbot today's brief</p>
            <p className="mt-0.5 text-muted">It checks your email for replies, picks the best jobs with you and writes every CV and letter.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => copy(brief, "brief")}>
                {copied === "brief" ? "Copied: paste it into your chatbot" : "Copy today's brief"}
              </button>
              <button type="button" className="btn-ghost" onClick={() => copy(`Open this and follow it: ${link}`, "link")}>
                {copied === "link" ? "Copied" : "Or copy a link to it"}
              </button>
            </div>
          </li>
          <li>
            <p className="font-medium">2. Paste back its whole answer</p>
            <form action={action} className="mt-2 space-y-2">
              <textarea name="answer" rows={4} required className="field font-mono text-xs"
                placeholder="Paste everything from === UPDATES === down" />
              <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save everything"}</button>
            </form>
            {state && (
              <div className="mt-2 text-sm">
                {state.lines.map((l) => <p key={l} className="text-accent">✓ {l}</p>)}
                {state.problems.map((p) => <p key={p} className="text-warn">{p}</p>)}
              </div>
            )}
          </li>
          <li>
            <p className="font-medium">3. Apply with what's ready below, press "I applied", done for today.</p>
          </li>
        </ol>
      </div>
    </section>
  );
}
