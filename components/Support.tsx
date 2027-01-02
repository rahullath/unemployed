"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { KINDS, MAX_MESSAGE, SUPPORT_URL, payload, sendSupport, type KindId } from "@/lib/support";

const OPEN = "support:open";

/** On every tab: say what's wrong, right where it happened. Goes to the person who makes unemployed. */
export function Support() {
  const path = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<KindId>("broken");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ kind: KindId; message: string }>).detail;
      setKind(d.kind); setMessage(d.message); setState("idle"); setError(""); setOpen(true);
    };
    window.addEventListener(OPEN, on);
    return () => window.removeEventListener(OPEN, on);
  }, []);
  useEffect(() => {
    if (!open) return;
    const t = box.current;
    t?.focus(); t?.setSelectionRange(t.value.length, t.value.length);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  // A phone's keyboard covers the bottom of the page, so the panel shrinks to what's still visible and scrolls inside.
  useEffect(() => {
    const v = window.visualViewport;
    if (!open || !v) return;
    const fit = () => panel.current?.style.setProperty("max-height", `${Math.max(220, v.height - 76 - (window.innerWidth < 640 && v.height > window.innerHeight - 100 ? 72 : 0))}px`);
    fit(); v.addEventListener("resize", fit);
    return () => v.removeEventListener("resize", fit);
  }, [open]);
  const close = () => { setOpen(false); button.current?.focus(); };

  if (SUPPORT_URL === "off") return null;
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) { setError("Write a few words first."); return; }
    setState("sending"); setError("");
    const r = await sendSupport(payload(kind, message, contact, path));
    if (r.ok) { setState("sent"); setMessage(""); } else { setState("idle"); setError(r.error); }
  };

  return (
    <>
      <button ref={button} type="button" aria-expanded={open} aria-controls="support-panel"
        onClick={() => { if (state === "sent") setState("idle"); setOpen((o) => !o); }}
        className="flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-sm sm:min-h-9 text-ink hover:border-ink/25">
        <svg viewBox="0 0 20 20" className="h-4 w-4 text-accent" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <circle cx="10" cy="10" r="8" /><path d="M10 6v4.6" /><path d="M10 13.9h.01" strokeWidth="2.2" />
        </svg>
        Help
      </button>
      {open && (
        <div id="support-panel" ref={panel} role="dialog" aria-label="Get help or report a problem"
          className="card fixed inset-x-3 top-[72px] z-30 max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain p-5 sm:absolute sm:inset-x-auto sm:right-4 sm:top-16 sm:w-96">
          {state === "sent" ? (
            <div role="status">
              <p className="font-semibold">Sent. Thank you.</p>
              <p className="mt-1 text-sm text-muted">One person makes this and reads every message.{contact.trim() ? " You'll get a reply if there's something to answer." : ""}</p>
              <button type="button" className="btn-ghost mt-4" onClick={close}>Close</button>
            </div>
          ) : (
            <form onSubmit={send} className="space-y-4">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="What is it about?">
                {KINDS.map((k) => (
                  <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}
                    className={`min-h-11 rounded-full px-3.5 text-sm sm:min-h-9 ${kind === k.id ? "bg-ink text-white" : "bg-paper text-ink ring-1 ring-line"}`}>{k.label}</button>
                ))}
              </div>
              <div>
                <label className="label" htmlFor="support-message">Your message</label>
                <textarea id="support-message" ref={box} className="field" rows={5} maxLength={MAX_MESSAGE - 40} value={message}
                  placeholder={KINDS.find((k) => k.id === kind)!.hint} onChange={(e) => setMessage(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="support-contact">Email, if you'd like a reply (optional)</label>
                <input id="support-contact" type="email" autoComplete="email" className="field" maxLength={200} value={contact} onChange={(e) => setContact(e.target.value)} />
              </div>
              {error && <p role="alert" className="text-sm text-rose-ink">{error}</p>}
              <div className="flex gap-2">
                <button className="btn-accent" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send"}</button>
                <button type="button" className="btn-quiet" onClick={close}>Cancel</button>
              </div>
              <p className="text-xs text-muted">
                Goes to the person who makes unemployed. Only what's written here is sent, plus which screen you're on. Your profile and applications stay in your own site.
              </p>
            </form>
          )}
        </div>
      )}
    </>
  );
}

/** "Shouldn't be here" on a job: opens the same panel with the advert filled in. Nothing is sent until they press Send. */
export function ReportJob({ title, company, url, className = "btn-quiet" }: { title: string; company: string; url: string; className?: string }) {
  if (SUPPORT_URL === "off") return null;
  return (
    <button type="button" className={className}
      onClick={() => window.dispatchEvent(new CustomEvent(OPEN, { detail: { kind: "fake", message: `${title} at ${company}\n${url}\n\nIt shouldn't be here because: ` } }))}>
      Shouldn't be here?
    </button>
  );
}
