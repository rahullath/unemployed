"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { applyFromChatbot, type ApplyResult } from "@/app/actions";

export function Session({ brief, link, connected }: { brief: string; link: string; connected: boolean }) {
  const [copied, setCopied] = useState("");
  const [state, action, pending] = useActionState(applyFromChatbot, null as ApplyResult | null);
  const copy = async (text: string, what: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(""), 1600);
  };

  const paste = (
    <div className="space-y-5">
      <Step n={1} title="Give your AI today's brief" body="It checks your email, picks the best jobs with you and writes every CV and letter.">
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-accent" onClick={() => copy(brief, "brief")}>
            {copied === "brief" ? "Copied: paste it into your AI" : "Copy today's brief"}
          </button>
          <button type="button" className="btn-ghost" onClick={() => copy(`Open this and follow it: ${link}`, "link")}>
            {copied === "link" ? "Copied" : "Copy a link instead"}
          </button>
        </div>
      </Step>
      <Step n={2} title="Paste back its whole answer">
        <form action={action} className="mt-3 space-y-2">
          <textarea name="answer" rows={3} required className="field font-mono text-xs" placeholder="Everything from === UPDATES === down" />
          <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save everything"}</button>
        </form>
        {state && (
          <div className="mt-3 space-y-1 text-sm">
            {state.lines.map((l) => <p key={l} className="text-mint-ink">✓ {l}</p>)}
            {state.problems.map((p) => <p key={p} className="text-warn">{p}</p>)}
          </div>
        )}
      </Step>
      <Step n={3} title="Apply with what's ready below, press I applied. Done for today." />
    </div>
  );

  return (
    <section className="card mt-6 overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line/70 bg-gradient-to-r from-accent-soft to-white px-5 py-3">
        <p className="text-sm font-semibold">Today's session <span className="hidden font-normal text-muted sm:inline">· 20–30 minutes</span></p>
        {connected ? <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-medium text-mint-ink">AI connected</span>
          : <Link href="/connect" className="tap whitespace-nowrap text-xs font-medium text-muted hover:text-ink">Connect your AI →</Link>}
      </div>
      <div className="p-5">
        {connected ? (
          <>
            <p className="text-[17px] font-medium">Open your AI and say:</p>
            <button type="button" onClick={() => copy("Start my job session.", "say")}
              className="mt-3 w-full rounded-xl border border-dashed border-accent/40 bg-accent-soft/50 px-4 py-3 text-left font-medium text-ink transition hover:bg-accent-soft">
              “Start my job session.” <span className="float-right text-xs font-normal text-muted">{copied === "say" ? "copied" : "tap to copy"}</span>
            </button>
            <p className="mt-3 text-sm text-muted">It reads your brief and email, writes the applications and saves them here. Then apply with what's ready below.</p>
            <details className="mt-4 rounded-xl bg-paper px-4 py-3 text-sm">
              <summary className="font-medium text-muted">Using a different AI today? Copy and paste instead</summary>
              <div className="mt-4">{paste}</div>
            </details>
          </>
        ) : paste}
      </div>
    </section>
  );
}

function Step({ n, title, body, children }: { n: number; title: string; body?: string; children?: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-white">{n}</span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        {body && <p className="mt-0.5 text-sm text-muted">{body}</p>}
        {children}
      </div>
    </div>
  );
}
