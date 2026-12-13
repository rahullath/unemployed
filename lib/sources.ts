// Job boards. Each returns the same shape; scoring and filtering happen elsewhere.
// Official feeds and APIs first. LinkedIn's public job search is read lightly (a few pages a day), as a person would.
import type { Job } from "./rules.ts";
import { isRemote } from "./geo.ts";

export type Raw = Omit<Job, "distance_miles"> & { lat?: number; lon?: number };
export type SearchArgs = { keyword: string; postcode: string; town: string; miles: number; keys: Keys };
export type Keys = { adzuna_id?: string; adzuna_key?: string; reed_key?: string };

const UA = "Mozilla/5.0 (compatible; unemployed-job-search/0.1; +https://github.com/rahullath/unemployed)";
const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
const day = (d: Date) => (Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10));
const get = async (url: string, headers: Record<string, string> = {}) => {
  const r = await fetch(url, { headers: { "User-Agent": UA, ...headers }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
  return r;
};

export async function nhs(a: SearchArgs): Promise<Raw[]> {
  const out: Raw[] = [];
  for (let page = 1; page <= 2; page++) {
    const q = new URLSearchParams({ keyword: a.keyword, location: a.postcode, distance: String(a.miles), page: String(page) });
    const xml = await (await get(`https://www.jobs.nhs.uk/api/v1/search_xml?${q}`)).text();
    const items = xml.match(/<vacancyDetails>[\s\S]*?<\/vacancyDetails>/g) || [];
    for (const v of items) {
      const f = (t: string) => decode(v.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))?.[1] || "");
      const loc = (v.match(/<location>([\s\S]*?)<\/location>/g) || []).map(decode).join("; ");
      out.push({
        id: "nhs:" + f("reference"),
        source: "nhs",
        title: f("title"),
        company: f("employer"),
        location: loc,
        url: f("url"),
        salary_text: f("salary"),
        posted: f("postDate").slice(0, 10) || null,
        closes: f("closeDate").slice(0, 10) || null,
        description: f("description").slice(0, 4000),
        remote: isRemote(loc),
      });
    }
    const pages = Number(xml.match(/<totalPages>(\d+)</)?.[1] || 1);
    if (page >= pages) break;
  }
  return out;
}

export async function linkedin(a: SearchArgs): Promise<Raw[]> {
  const out: Raw[] = [];
  for (const start of [0, 25]) {
    const q = new URLSearchParams({
      keywords: a.keyword,
      location: `${a.town}, United Kingdom`,
      distance: String(Math.min(a.miles, 50)),
      f_TPR: "r604800",
      start: String(start),
    });
    const html = await (await get(`https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?${q}`)).text();
    const cards = html.split(/<li>/).slice(1);
    for (const c of cards) {
      const id = c.match(/jobPosting:(\d+)/)?.[1];
      const title = decode(c.match(/base-search-card__title[^>]*>([\s\S]*?)<\/h3>/)?.[1] || "");
      if (!id || !title) continue;
      const company = decode(c.match(/base-search-card__subtitle[^>]*>([\s\S]*?)<\/h4>/)?.[1] || "");
      const location = decode(c.match(/job-search-card__location[^>]*>([\s\S]*?)<\/span>/)?.[1] || "");
      const salary = decode(c.match(/job-search-card__salary-info[^>]*>([\s\S]*?)<\/span>/)?.[1] || "");
      out.push({
        id: "linkedin:" + id,
        source: "linkedin",
        title,
        company,
        location,
        url: `https://www.linkedin.com/jobs/view/${id}`,
        salary_text: salary,
        posted: c.match(/datetime="(\d{4}-\d{2}-\d{2})"/)?.[1] || null,
        closes: null,
        description: "",
        remote: isRemote(`${title} ${location}`),
      });
    }
    if (cards.length < 20) break;
  }
  return out;
}

export async function adzuna(a: SearchArgs): Promise<Raw[]> {
  if (!a.keys.adzuna_id || !a.keys.adzuna_key) return [];
  const q = new URLSearchParams({
    app_id: a.keys.adzuna_id,
    app_key: a.keys.adzuna_key,
    what: a.keyword,
    where: a.postcode,
    distance: String(Math.round(a.miles * 1.609)),
    max_days_old: "14",
    results_per_page: "50",
    "content-type": "application/json",
  });
  const j = await (await get(`https://api.adzuna.com/v1/api/jobs/gb/search/1?${q}`)).json();
  return (j.results || []).map((r: Record<string, any>): Raw => {
    const sal = r.salary_min ? `£${Math.round(r.salary_min)}${r.salary_max ? ` - £${Math.round(r.salary_max)}` : ""}` : "";
    const loc = r.location?.display_name || "";
    return {
      id: "adzuna:" + r.id,
      source: "adzuna",
      title: decode(r.title || ""),
      company: decode(r.company?.display_name || ""),
      location: loc,
      url: r.redirect_url,
      salary_text: sal,
      posted: r.created ? day(new Date(r.created)) : null,
      closes: null,
      description: decode(r.description || ""),
      remote: isRemote(`${r.title} ${loc} ${r.description}`),
      lat: r.latitude,
      lon: r.longitude,
    };
  });
}

export async function reed(a: SearchArgs): Promise<Raw[]> {
  if (!a.keys.reed_key) return [];
  const q = new URLSearchParams({
    keywords: a.keyword,
    locationName: a.postcode,
    distanceFromLocation: String(a.miles),
    resultsToTake: "50",
  });
  const auth = Buffer.from(a.keys.reed_key + ":").toString("base64");
  const j = await (await get(`https://www.reed.co.uk/api/1.0/search?${q}`, { Authorization: "Basic " + auth })).json();
  const ukDate = (s: string) => {
    const m = (s || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
  };
  return (j.results || []).map((r: Record<string, any>): Raw => ({
    id: "reed:" + r.jobId,
    source: "reed",
    title: decode(r.jobTitle || ""),
    company: decode(r.employerName || ""),
    location: r.locationName || "",
    url: r.jobUrl,
    salary_text: r.minimumSalary ? `£${r.minimumSalary}${r.maximumSalary ? ` - £${r.maximumSalary}` : ""}` : "",
    posted: ukDate(r.date),
    closes: ukDate(r.expirationDate),
    description: decode(r.jobDescription || ""),
    remote: isRemote(`${r.jobTitle} ${r.locationName} ${r.jobDescription}`),
  }));
}

export const SOURCES = { nhs, linkedin, adzuna, reed };
