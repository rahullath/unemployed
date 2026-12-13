// Places to coordinates with postcodes.io (free, no key, UK only). Results are cached in the places table.
import { hasDb, sql } from "./db.ts";

export type Point = { lat: number; lon: number };
const POSTCODE = /\b([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})?\b/i;
const memo = new Map<string, Point | null>();

async function lookup(q: string, near?: Point | null): Promise<Point | null> {
  const pc = q.match(POSTCODE);
  const tries: string[] = [];
  if (pc && pc[2]) tries.push(`https://api.postcodes.io/postcodes/${encodeURIComponent(pc[1] + pc[2])}`);
  if (pc) tries.push(`https://api.postcodes.io/outcodes/${encodeURIComponent(pc[1])}`);
  const place = q.split(",")[0].replace(/\b(city centre|town centre|area|and surrounding)\b/gi, "").trim();
  if (place && !/^(united kingdom|england|uk|scotland|wales)$/i.test(place))
    tries.push(`https://api.postcodes.io/places?q=${encodeURIComponent(place)}&limit=${near ? 10 : 1}`);
  for (const u of tries) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) continue;
      const j = await r.json();
      // Place names repeat (Bootle, Merseyside and Bootle, Cumbria): take the one nearest home.
      const list = (Array.isArray(j.result) ? j.result : [j.result]).filter((x: any) => x && typeof x.latitude === "number");
      if (near && list.length > 1)
        list.sort((a: any, b: any) => miles(near, { lat: a.latitude, lon: a.longitude }) - miles(near, { lat: b.latitude, lon: b.longitude }));
      const res = list[0];
      if (res && typeof res.latitude === "number") return { lat: res.latitude, lon: res.longitude };
    } catch {
      /* try the next form */
    }
  }
  return null;
}

export async function locate(text: string, near?: Point | null): Promise<Point | null> {
  const q = (text || "").trim().toLowerCase();
  if (!q) return null;
  if (memo.has(q)) return memo.get(q)!;
  if (hasDb) {
    const rows = await sql`select lat, lon from places where q = ${q}`;
    if (rows.length) {
      const p = rows[0].lat == null ? null : { lat: rows[0].lat, lon: rows[0].lon };
      memo.set(q, p);
      return p;
    }
  }
  const p = await lookup(text, near);
  memo.set(q, p);
  if (hasDb) await sql`insert into places (q, lat, lon) values (${q}, ${p?.lat ?? null}, ${p?.lon ?? null}) on conflict (q) do nothing`;
  return p;
}

/** Town or district for a postcode, used as the search location on boards that want a place name. */
export async function townFor(postcode: string): Promise<string> {
  try {
    const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(postcode.replace(/\s/g, ""))}`, {
      signal: AbortSignal.timeout(8000),
    });
    const j = await r.json();
    return j.result?.admin_district || j.result?.parish || postcode;
  } catch {
    return postcode;
  }
}

/** England, Scotland, Wales or Northern Ireland, so the Alerts page can suggest the right national boards. */
export async function nationFor(postcode: string): Promise<string | null> {
  if (!postcode) return null;
  try {
    const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(postcode.replace(/\s/g, ""))}`, {
      signal: AbortSignal.timeout(8000),
    });
    const j = await r.json();
    if (j.result?.country) return j.result.country;
    const o = await (await fetch(`https://api.postcodes.io/outcodes/${encodeURIComponent(postcode.split(" ")[0])}`, {
      signal: AbortSignal.timeout(8000),
    })).json();
    return o.result?.country?.[0] || null;
  } catch {
    return null;
  }
}

export function miles(a: Point, b: Point): number {
  const R = 3958.8;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const isRemote = (s: string) => /\b(remote|home[- ]?based|work from home|wfh|fully flexible location)\b/i.test(s);
