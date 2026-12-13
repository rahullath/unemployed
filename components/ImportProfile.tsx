"use client";
import { useActionState } from "react";
import { importProfile } from "@/app/actions";

export function ImportProfile() {
  const [state, action, pending] = useActionState(importProfile, null as null | { ok: boolean; warnings: string[] });
  return (
    <form action={action} className="space-y-3">
      <textarea name="json" rows={8} required className="field font-mono text-xs"
        placeholder={'Paste the whole answer from your chatbot here. It starts with { "name": ...'} />
      <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save my profile"}</button>
      {state?.ok && <p className="text-sm text-accent">Saved.</p>}
      {state?.warnings.map((w) => <p key={w} className="text-sm text-warn">{w}</p>)}
    </form>
  );
}
