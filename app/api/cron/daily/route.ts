import { NextResponse } from "next/server";
import { runDaily } from "@/lib/daily";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

// Vercel calls this every morning (vercel.json) with "Authorization: Bearer <CRON_SECRET>".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  try {
    return NextResponse.json(await runDaily());
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
