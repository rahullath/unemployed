import { checkAdvert } from "@/lib/redflags";

/** The same check as the public page, run on the saved advert. Quiet when there's nothing to say. */
export function AdvertCheck({ text }: { text: string }) {
  const { verdict, flags } = checkAdvert(text);
  if (verdict !== "stop" && verdict !== "check") return null;
  return (
    <details className={`mt-5 rounded-2xl p-4 text-sm ${verdict === "stop" ? "bg-rose" : "bg-sun"}`} open={verdict === "stop"}>
      <summary className="font-semibold">{verdict === "stop" ? "Before you pay or send anything, read this" : `${flags.length} thing${flags.length === 1 ? "" : "s"} to check in this advert`}</summary>
      <ul className="mt-3 space-y-3">
        {flags.map((f) => (
          <li key={f.id}><p className="font-medium">{f.title}</p>{f.quote && <p className="mt-0.5 italic">“{f.quote}”</p>}<p className="mt-0.5">{f.why}</p></li>
        ))}
      </ul>
    </details>
  );
}
