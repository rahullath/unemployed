import postgres from "postgres";

const url = process.env.POSTGRES_URL || process.env.DATABASE_URL || "";

export const hasDb = Boolean(url);

declare global {
  // eslint-disable-next-line no-var
  var __sql: ReturnType<typeof postgres> | undefined;
}

/** One small pool per server instance. prepare:false because Supabase's pooler runs in transaction mode. */
export const sql =
  globalThis.__sql ??
  (globalThis.__sql = postgres(url || "postgres://missing/none", { prepare: false, max: 3, idle_timeout: 20 }));

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const rows = await sql`select value from settings where key = ${key}`;
  return rows.length ? (rows[0].value as T) : fallback;
}

export async function setSetting(key: string, value: unknown) {
  await sql`insert into settings (key, value) values (${key}, ${sql.json(value as never)})
            on conflict (key) do update set value = excluded.value, updated_at = now()`;
}

/** The saved profile, always in the current shape (older saves lack newer fields). */
export async function getProfile() {
  const { parseProfile, EMPTY_PROFILE } = await import("./profile.ts");
  return parseProfile(await getSetting("profile", EMPTY_PROFILE)).profile;
}
