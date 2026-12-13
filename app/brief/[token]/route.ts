import { sameSecret } from "@/lib/mcp";
import { hasDb, getSetting, setSetting } from "@/lib/db";
import { loadBrief } from "@/lib/briefdata";

export const dynamic = "force-dynamic";

// The person's private brief, for chatbots that can open links. The long random token is the only key:
// it can be changed in Settings, which kills the old link. Read-only, and holds no keys or passwords.
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const want = hasDb ? await getSetting<string>("brief_token", "") : "";
  if (!want || token.length < 32 || !sameSecret(token, want)) return new Response("Not found", { status: 404 });
  await setSetting("brief_last_seen", new Date().toISOString());
  return new Response(await loadBrief(), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}
