import { connection, NextResponse } from "next/server";
import { loadApproaches } from "@/lib/orbit/approaches";
import type { ApproachesPayload } from "@/lib/orbit/types";

// Close approaches in the next 30 days within 0.05 au (JPL CAD + NASA NeoWs).
export async function GET() {
  await connection();
  const payload: ApproachesPayload = await loadApproaches();
  return NextResponse.json(payload, {
    headers: { "Cache-Control": "public, max-age=1800, stale-while-revalidate=21600" },
  });
}
