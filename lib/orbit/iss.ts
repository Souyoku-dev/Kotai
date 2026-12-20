// lib/orbit/iss.ts
// The ISS's position from wheretheiss.at, to cross-check our own SGP4 result.
// Short cache (30 s): it only says where the station is right now.

import { cached } from "@/lib/sources/cache";
import type { IssCheck, SourceStatus } from "./types";

const ISS_URL = "https://api.wheretheiss.at/v1/satellites/25544";

export async function loadIssCheck(): Promise<{ iss: IssCheck | null; sources: SourceStatus[] }> {
  try {
    const iss = await cached("orbit-iss", 30_000, async (): Promise<IssCheck> => {
      const res = await fetch(ISS_URL, { cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = (await res.json()) as Record<string, unknown>;
      const nums = [d.latitude, d.longitude, d.altitude, d.velocity, d.timestamp].map(Number);
      if (!nums.every(Number.isFinite)) throw new Error("answer had no position");
      const [latitude, longitude, altitudeKm, velocityKmh, ts] = nums;
      return {
        latitude,
        longitude,
        altitudeKm,
        velocityKmh,
        timestamp: new Date(ts * 1000).toISOString(),
        source: "Where the ISS at?",
        sourceUrl: ISS_URL,
        fetchedAt: new Date().toISOString(),
      };
    });
    return { iss, sources: [{ id: "wheretheiss", name: "Where the ISS at?", url: ISS_URL, ok: true, fetchedAt: iss.fetchedAt, count: 1 }] };
  } catch (err) {
    return {
      iss: null,
      sources: [{ id: "wheretheiss", name: "Where the ISS at?", url: ISS_URL, ok: false, fetchedAt: null, error: String((err as Error)?.message ?? err) }],
    };
  }
}
