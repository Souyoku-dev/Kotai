// app/api/debug-fetcher/route.ts  — TEMPORARY, delete before merging
import { NextResponse } from "next/server";
import { fetchIss } from "@/lib/sources/iss";
import { fetchAsteroids } from "@/lib/sources/neows";
import { fetchLaunches } from "@/lib/sources/launches";
import { fetchApod } from "@/lib/sources/apod";

export async function GET() {
  const sources = {
    iss: fetchIss,
    asteroids: fetchAsteroids,
    launches: fetchLaunches,
    apod: fetchApod,
  } as const;

  const out: Record<string, unknown> = {};
  await Promise.all(
    Object.entries(sources).map(async ([name, fn]) => {
      const t = Date.now();
      try {
        const facts = await fn();
        // Enforce the per-source cap here too so the debug output matches what runFetcher will see.
        const capped = facts.slice(0, 14);
        out[name] = {
          ok: true,
          count: facts.length,
          shown: capped.length,
          ms: Date.now() - t,
          facts: capped,
        };
      } catch (e) {
        out[name] = {
          ok: false,
          error: (e as Error)?.message ?? "unknown error",
          ms: Date.now() - t,
        };
      }
    })
  );
  return NextResponse.json(out);
}
