"use client";
import { useEffect, useState } from "react";

type Prompt = Event & { prompt: () => Promise<void> };

/** Chrome and Edge offer a one-tap install; iPhones need the Share menu, explained next to it. */
export function InstallButton() {
  const [evt, setEvt] = useState<Prompt | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    const h = (e: Event) => { e.preventDefault(); setEvt(e as Prompt); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (installed) return <p className="text-sm font-medium text-mint-ink">✓ You're using the installed app.</p>;
  if (!evt) return null;
  return <button type="button" className="btn-accent" onClick={() => evt.prompt()}>Install on this device</button>;
}
