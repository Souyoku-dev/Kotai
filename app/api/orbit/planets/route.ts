import { connection, NextResponse, type NextRequest } from "next/server";
import { planetsAt } from "@/lib/orbit/ephemeris";
import type { PlanetsPayload } from "@/lib/orbit/types";

// Planet positions from astronomy-engine for ?date=ISO (default now). No network.
export async function GET(req: NextRequest) {
  await connection();
  const q = req.nextUrl.searchParams.get("date");
  const date = q ? new Date(q) : new Date();
  if (Number.isNaN(date.getTime())) {
    return NextResponse.json({ error: "date must be an ISO date" }, { status: 400 });
  }
  const payload: PlanetsPayload = {
    date: date.toISOString(),
    planets: planetsAt(date),
    sources: [
      {
        id: "astronomy-engine",
        name: "Astronomy Engine (computed, no network)",
        url: "https://github.com/cosinekitty/astronomy",
        ok: true,
        fetchedAt: new Date().toISOString(),
        count: 9,
      },
    ],
  };
  return NextResponse.json(payload, { headers: { "Cache-Control": "public, max-age=60" } });
}
