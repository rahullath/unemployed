"use client";
import { useEffect, useRef, useState } from "react";

type Q = { q: string; tip: string; story: { title: string; what: string; result: string } | null };
type Phase = "ready" | "think" | "answer" | "done";
const THINK = 30;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** One question at a time against a clock, like a recorded or AI interview. Recording never leaves the page. */
export function Practice({ questions }: { questions: Q[] }) {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [limit, setLimit] = useState(90);
  const [left, setLeft] = useState(THINK);
  const [record, setRecord] = useState(false);
  const [clip, setClip] = useState("");
  const [note, setNote] = useState("");
  const live = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const q = questions[i];

  const stopCamera = () => {
    if (rec.current?.state === "recording") rec.current.stop();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null; rec.current = null;
  };
  useEffect(() => stopCamera, []);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip); }, [clip]);

  const answer = () => {
    setPhase("answer"); setLeft(limit);
    if (!stream.current) return;
    const parts: Blob[] = [];
    const r = new MediaRecorder(stream.current);
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = () => setClip(URL.createObjectURL(new Blob(parts, { type: r.mimeType })));
    r.start(); rec.current = r;
  };
  const finish = () => { setPhase("done"); stopCamera(); };

  // Timed from the clock, so a phone that pauses the page doesn't stretch the answer.
  useEffect(() => {
    if (phase !== "think" && phase !== "answer") return;
    const end = Date.now() + (phase === "think" ? THINK : limit) * 1000;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { clearInterval(t); if (phase === "think") answer(); else finish(); }
    }, 250);
    return () => clearInterval(t);
  }, [phase, i]);
  useEffect(() => { if (live.current && stream.current) live.current.srcObject = stream.current; }, [phase]);

  const start = async () => {
    setClip(""); setNote("");
    if (record) {
      try { stream.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); }
      catch { setNote("The camera or microphone isn't available, so this one won't be recorded. The timer still works."); }
    }
    setLeft(THINK); setPhase("think");
  };
  const go = (n: number) => { stopCamera(); setClip(""); setNote(""); setPhase("ready"); setI(n); };

  return (
    <section className="card mt-4 p-5 sm:p-6">
      <p className="text-sm text-muted">Question {i + 1} of {questions.length}</p>
      <h3 className="display mt-2 text-2xl leading-snug sm:text-3xl">{q.q}</h3>

      {phase === "ready" && (
        <>
          <p className="mt-4 text-sm">{q.tip}</p>
          {q.story && (
            <div className="mt-4 rounded-xl bg-paper p-4 text-sm">
              <p className="font-semibold">You could use: {q.story.title}</p>
              <p className="mt-1 text-muted">{q.story.what}{q.story.result ? ` ${q.story.result}.`.replace("..", ".") : ""}</p>
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-end gap-4">
            <div>
              <label className="label" htmlFor="limit">Time to answer</label>
              <select id="limit" className="field w-auto" value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
                <option value={60}>1 minute</option><option value={90}>1½ minutes</option><option value={120}>2 minutes</option><option value={180}>3 minutes</option>
              </select>
            </div>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" className="h-5 w-5 accent-accent" checked={record} onChange={(e) => setRecord(e.target.checked)} />
              Record me, so I can watch it back
            </label>
          </div>
          {record && <p className="mt-2 text-xs text-muted">The recording stays in this page. It isn't uploaded or saved, and it's gone when you move on.</p>}
          <button type="button" className="btn-accent mt-5" onClick={start}>Start: {THINK} seconds to think</button>
        </>
      )}

      {(phase === "think" || phase === "answer") && (
        <div className="mt-5">
          <p className="text-sm text-muted">{phase === "think" ? "Think. Your answer starts at zero." : stream.current ? "Answer now. Recording." : "Answer now, out loud."}</p>
          <p className={`display text-6xl tabular-nums ${phase === "answer" && left <= 10 ? "text-accent" : ""}`} role="timer">{mmss(left)}</p>
          {stream.current && <video ref={live} autoPlay muted playsInline className="mt-4 w-full max-w-sm -scale-x-100 rounded-xl bg-ink" />}
          <div className="mt-5">
            {phase === "think" ? <button type="button" className="btn-primary" onClick={answer}>I'm ready, start now</button>
              : <button type="button" className="btn-primary" onClick={finish}>I've finished</button>}
          </div>
        </div>
      )}

      {phase === "done" && (
        <div className="mt-5">
          <p className="font-semibold">Done. Ask yourself three things:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm"><li>Did I say what I did, not what we did?</li><li>Did I say how it ended?</li><li>Would a stranger have followed it?</li></ul>
          {clip && <video src={clip} controls playsInline className="mt-4 w-full max-w-sm rounded-xl bg-ink" />}
          <div className="mt-5 flex flex-wrap gap-2">
            {i + 1 < questions.length && <button type="button" className="btn-accent" onClick={() => go(i + 1)}>Next question</button>}
            <button type="button" className="btn-ghost" onClick={() => go(i)}>Try it again</button>
          </div>
        </div>
      )}
      {note && <p role="status" className="mt-4 text-sm text-warn">{note}</p>}

      <details className="mt-6 border-t border-line pt-4 text-sm">
        <summary className="font-medium">All {questions.length} questions</summary>
        <ol className="mt-3 space-y-1">
          {questions.map((x, n) => (
            <li key={x.q}><button type="button" onClick={() => go(n)} className={`min-h-11 w-full rounded-lg px-3 py-2 text-left hover:bg-paper ${n === i ? "bg-paper font-medium" : "text-muted"}`}>{x.q}</button></li>
          ))}
        </ol>
      </details>
    </section>
  );
}
