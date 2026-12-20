import { connection, NextResponse } from "next/server";
import { loadIssCheck } from "@/lib/orbit/iss";
import type { IssPayload } from "@/lib/orbit/types";

// The ISS's position from wheretheiss.at, to cross-check our SGP4 position.
export async function GET() {
  await connection();
  const payload: IssPayload = await loadIssCheck();
  return NextResponse.json(payload, { headers: { "Cache-Control": "public, max-age=30" } });
}
