// The morning email, sent with the person's own Resend key to their own address.
import type { Profile } from "./profile.ts";
import { niceSalary, shortPlace } from "./md.ts";

export type PickedJob = {
  id: string; title: string; company: string; location: string; url: string; salary_text: string;
  distance_miles: number | null; score: number; reasons: string[]; closes: string | Date | null; source: string;
};

const day = (d: string | Date) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Group by place (remote first, then nearest), best score first inside each group. */
export function groupByPlace(jobs: PickedJob[]) {
  const key = (j: PickedJob) =>
    /remote|home/i.test(j.location) && j.distance_miles == null ? "Remote" : (j.location.split(/[,;]/)[0] || "Other").trim();
  const groups = new Map<string, PickedJob[]>();
  for (const j of [...jobs].sort((a, b) => b.score - a.score)) {
    const k = key(j);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(j);
  }
  const near = (g: PickedJob[]) => Math.min(...g.map((j) => j.distance_miles ?? (/remote/i.test(j.location) ? -1 : 999)));
  return [...groups.entries()].sort((a, b) => near(a[1]) - near(b[1]));
}

export function renderEmail(jobs: PickedJob[], siteUrl: string) {
  const groups = groupByPlace(jobs);
  const card = (j: PickedJob) => `
    <tr><td style="padding:14px 0;border-bottom:1px solid #eee">
      <a href="${esc(j.url)}" style="font-size:16px;font-weight:600;color:#111;text-decoration:none">${esc(j.title)}</a>
      <div style="color:#444;font-size:14px;margin-top:2px">${esc(j.company)} · ${esc(shortPlace(j.location))}${j.salary_text ? " · " + esc(niceSalary(j.salary_text)) : ""}</div>
      <div style="color:#777;font-size:13px;margin-top:4px">${j.score}/100 · ${esc(j.reasons.slice(0, 4).join(" · "))}${j.closes ? " · closes " + esc(day(j.closes)) : ""}</div>
      ${siteUrl ? `<div style="margin-top:6px;font-size:13px"><a href="${esc(siteUrl)}/job/${encodeURIComponent(j.id)}" style="color:#2f5d50">CV and letter for this job →</a></div>` : ""}
    </td></tr>`;
  const body = groups
    .map(([place, js]) => `<tr><td style="padding-top:22px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#2f5d50">${esc(place)}</td></tr>${js.map(card).join("")}`)
    .join("");
  const html = `<!doctype html><html><body style="margin:0;background:#f6f5f1;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table width="100%" style="max-width:600px;background:#fff;border-radius:12px;padding:8px 24px 24px" cellpadding="0" cellspacing="0">
  <tr><td style="padding-top:18px;font-size:20px;font-weight:700;color:#111">Your ${jobs.length} best jobs today</td></tr>
  <tr><td style="color:#666;font-size:14px;padding-top:4px">Training schemes, scams, senior roles and anything too far are already filtered out.</td></tr>
  ${body}
  ${siteUrl ? `<tr><td style="padding-top:20px;font-size:13px"><a href="${esc(siteUrl)}" style="color:#2f5d50">Open your job search →</a></td></tr>` : ""}
  </table></td></tr></table></body></html>`;
  const text = groups
    .map(([place, js]) => `${place.toUpperCase()}\n` + js.map((j) => `- ${j.title}, ${j.company} (${j.score}/100)\n  ${j.url}`).join("\n"))
    .join("\n\n");
  return { html, text };
}

export async function sendMorningEmail(jobs: PickedJob[], profile: Profile, keys: { resend_key?: string }): Promise<string> {
  if (!keys.resend_key) return "not sent: add a Resend key in Settings";
  if (!profile.email) return "not sent: add your email to your profile";
  const site = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  const { html, text } = renderEmail(jobs, site);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${keys.resend_key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Job search <onboarding@resend.dev>",
      to: [profile.email],
      subject: `${jobs.length} jobs worth applying for today`,
      html,
      text,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (r.ok) return "sent";
  const err = await r.text();
  return `not sent: Resend said ${r.status} ${err.slice(0, 160)}`;
}
