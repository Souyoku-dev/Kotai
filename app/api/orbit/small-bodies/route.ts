import { connection, NextResponse } from "next/server";
import { loadSmallBodies } from "@/lib/orbit/sbdb";
import type { SmallBodiesPayload } from "@/lib/orbit/types";

// Asteroid and comet orbital elements from JPL SBDB, cached 24 h in memory.
export async function GET() {
  await connection();
  const payload: SmallBodiesPayload = await loadSmallBodies();
  return NextResponse.json(payload, {
    headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
  });
}
