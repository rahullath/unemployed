"use client";
import { useEffect, useRef, useState } from "react";
import { PUBLIC_URL } from "@/components/ShareApp";
import type { Tally } from "@/lib/followup";

const W = 1080, H = 1350, GUIDE = "unemployed.weltschmerz.app";
const ORANGE = "#e4572e", SOFT = "#f08f70", INK = "#1d1b24", CREAM = "#fffaf5";

const words = (t: Tally) => [
  `${t.sent} sent`, t.waiting && `${t.waiting} no answer yet`, t.no && `${t.no} no`, t.interviews && `${t.interviews} interview${t.interviews === 1 ? "" : "s"}`,
].filter(Boolean) as string[];

function draw(c: HTMLCanvasElement, t: Tally, title: string) {
  const x = c.getContext("2d")!;
  const css = getComputedStyle(document.documentElement);
  const body = css.getPropertyValue("--font-body") || "sans-serif", head = css.getPropertyValue("--font-head") || "serif";
  x.fillStyle = ORANGE; x.fillRect(0, 0, W, H);
  x.textBaseline = "alphabetic"; x.textAlign = "left";
  x.fillStyle = CREAM; x.font = `500 128px ${head}`;
  title.split("\n").forEach((l, i) => x.fillText(l, 64, 170 + i * 136));

  // One square per application: answers first, silence after. Past 120 the squares would be too small to count.
  const kinds = [...Array(t.interviews).fill("yes"), ...Array(t.no).fill("no"), ...Array(t.waiting).fill("")] as string[];
  const shown = kinds.slice(0, 120), top = 396, area = 540;
  let cols = 2;
  while (Math.ceil(shown.length / cols) * ((952 + 14) / cols) > area && cols < 20) cols++;
  const size = (952 + 14) / cols - 14;
  x.textAlign = "center"; x.textBaseline = "middle";
  shown.forEach((k, i) => {
    const px = 64 + (i % cols) * (size + 14), py = top + Math.floor(i / cols) * (size + 14);
    x.fillStyle = k === "yes" ? "#ffffff" : k === "no" ? INK : SOFT;
    x.beginPath(); x.roundRect(px, py, size, size, size * 0.24); x.fill();
    if (k && size > 44) { x.fillStyle = k === "yes" ? INK : "#ffffff"; x.font = `600 ${Math.min(56, size * 0.38)}px ${body}`; x.fillText(k, px + size / 2, py + size / 2); }
  });
  x.textAlign = "left"; x.textBaseline = "alphabetic"; x.fillStyle = INK;
  const w = words(t);
  x.font = `600 76px ${body}`; x.fillText(w[0], 64, 1040);
  x.font = `600 46px ${body}`; x.fillText(w.slice(1).join(", "), 64, 1108);
  x.beginPath(); x.arc(92, 1226, 28, 0, 7); x.fill();
  x.strokeStyle = "#fff"; x.lineWidth = 6; x.lineCap = x.lineJoin = "round";
  x.beginPath(); x.moveTo(80, 1227); x.lineTo(89, 1236); x.lineTo(105, 1217); x.stroke();
  x.font = `600 50px ${head}`; x.fillText(GUIDE, 140, 1243);
}

export function WeekCard({ week, all }: { week: Tally; all: Tally }) {
  const [range, setRange] = useState<"week" | "all">(week.sent >= 3 ? "week" : "all");
  const [canShare, setCanShare] = useState(false);
  const [said, setSaid] = useState("");
  const ref = useRef<HTMLCanvasElement>(null);
  const t = range === "week" ? week : all;
  const title = range === "week" ? "my week of\njob hunting" : "my job hunt\nso far";
  const text = `${range === "week" ? "my week of job hunting" : "my job hunt so far"}: ${words(t).join(", ")}.\n\n${PUBLIC_URL}`;

  useEffect(() => { setCanShare(typeof navigator.canShare === "function" && navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] })); }, []);
  useEffect(() => {
    let on = true;
    const css = getComputedStyle(document.documentElement);
    Promise.all([document.fonts.load(`600 40px ${css.getPropertyValue("--font-body")}`), document.fonts.load(`500 40px ${css.getPropertyValue("--font-head")}`), document.fonts.load(`600 40px ${css.getPropertyValue("--font-head")}`)])
      .catch(() => {}).then(() => { if (on && ref.current) draw(ref.current, t, title); });
    return () => { on = false; };
  }, [t, title]);

  const file = () => new Promise<File | null>((done) => ref.current!.toBlob((b) => done(b ? new File([b], "job-hunt.png", { type: "image/png" }) : null), "image/png"));
  const share = async () => { const f = await file(); if (f) navigator.share({ files: [f], text }).catch(() => {}); };
  const save = async () => {
    const f = await file(); if (!f) return;
    const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(text); setSaid("Copied"); setTimeout(() => setSaid(""), 1500); } catch {} };

  return (
    <section className="card mt-8 grid gap-5 p-5 sm:grid-cols-[200px_1fr]">
      <canvas ref={ref} width={W} height={H} role="img" aria-label={`Picture to share: ${words(t).join(", ")}`} className="w-full max-w-[200px] rounded-xl" />
      <div>
        <h2 className="font-semibold">Say how it's really going</h2>
        <p className="mt-1 text-sm text-muted">A picture of your numbers to post, if you want to. It never includes an employer or a job title, and nothing is posted for you.</p>
        {week.sent > 0 && week.sent !== all.sent && (
          <div className="mt-4 flex gap-1.5" role="group" aria-label="Which applications">
            {([["week", "Last 7 days"], ["all", "Everything"]] as const).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={range === k} onClick={() => setRange(k)} className={`min-h-11 rounded-full px-3.5 text-sm sm:min-h-9 ${range === k ? "bg-ink text-white" : "bg-paper ring-1 ring-line"}`}>{l}</button>
            ))}
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {canShare && <button type="button" className="btn-accent" onClick={share}>Share picture</button>}
          <button type="button" className={canShare ? "btn-ghost" : "btn-accent"} onClick={save}>Save picture</button>
          <button type="button" className="btn-ghost" onClick={copy}>{said || "Copy the words"}</button>
        </div>
      </div>
    </section>
  );
}
