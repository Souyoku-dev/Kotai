import { connection, NextResponse } from "next/server";
import { loadShowers } from "@/lib/orbit/showers";
import type { ShowersPayload } from "@/lib/orbit/types";

// IMO major meteor showers (local data) and their parent bodies' orbits (JPL SBDB).
export async function GET() {
  await connection();
  const payload: ShowersPayload = await loadShowers();
  return NextResponse.json(payload, {
    headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
  });
}
