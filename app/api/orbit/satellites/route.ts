import { connection, NextResponse } from "next/server";
import { loadSatellites } from "@/lib/orbit/celestrak";
import type { SatellitesPayload } from "@/lib/orbit/types";

// Satellite element sets (OMM) from CelesTrak, cached 2 h. SGP4 runs in the browser.
export async function GET() {
  await connection();
  const payload: SatellitesPayload = await loadSatellites();
  return NextResponse.json(payload, {
    headers: { "Cache-Control": "public, max-age=600, stale-while-revalidate=7200" },
  });
}
