// lib/sources/iss.ts
import type { Fact, Series, TrackPoint } from "./types";
import { cached } from "./cache";

const ISS_URL = "https://api.wheretheiss.at/v1/satellites/25544";
const TIMEOUT_MS = 8000;

export async function fetchIss(): Promise<Fact[]> {
  const res = await fetch(ISS_URL, {
    next: { revalidate: 30 },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`ISS source failed: HTTP ${res.status}`);

  const data = await res.json();
  const fmt = new Intl.NumberFormat("en-IN");
  const now = new Date().toISOString();

  const num = (v: unknown): number => {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new Error("ISS source returned non-numeric data");
    return n;
  };

  return [
    {
      id: "A-iss-lat",
      label: "ISS latitude",
      value: fmt.format(Number(num(data.latitude).toFixed(2))),
      raw: Number(num(data.latitude).toFixed(2)),
      unit: "°",
      source: "Where the ISS at?",
      url: ISS_URL,
      fetchedAt: now,
    },
    {
      id: "A-iss-lon",
      label: "ISS longitude",
      value: fmt.format(Number(num(data.longitude).toFixed(2))),
      raw: Number(num(data.longitude).toFixed(2)),
      unit: "°",
      source: "Where the ISS at?",
      url: ISS_URL,
      fetchedAt: now,
    },
    {
      id: "A-iss-alt",
      label: "ISS altitude",
      value: fmt.format(Number(num(data.altitude).toFixed(1))),
      raw: Number(num(data.altitude).toFixed(1)),
      unit: "km",
      source: "Where the ISS at?",
      url: ISS_URL,
      fetchedAt: now,
    },
    {
      id: "A-iss-vel",
      label: "ISS velocity",
      value: fmt.format(Number(num(data.velocity).toFixed(0))),
      raw: Number(num(data.velocity).toFixed(0)),
      unit: "km/h",
      source: "Where the ISS at?",
      url: ISS_URL,
      fetchedAt: now,
    },
  ];
}

// ---- Ground track for charts: 10 positions over the last 90 minutes ----
const TRACK_POINTS = 10;
const TRACK_SPAN_S = 90 * 60;

interface RawPosition {
  latitude?: unknown;
  longitude?: unknown;
  altitude?: unknown;
  velocity?: unknown;
  timestamp?: unknown;
}

export function fetchIssTrack(): Promise<Series> {
  // One shared track per minute, so repeated questions don't hit the API again.
  const minute = Math.floor(Date.now() / 60_000);
  return cached(`iss-track:${minute}`, 60_000, async () => {
    const now = minute * 60;
    const step = TRACK_SPAN_S / (TRACK_POINTS - 1);
    const stamps = Array.from({ length: TRACK_POINTS }, (_, i) =>
      Math.round(now - TRACK_SPAN_S + i * step)
    );
    const url = `${ISS_URL}/positions?timestamps=${stamps.join(",")}&units=kilometers`;
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`ISS track failed: HTTP ${res.status}`);

    const data = (await res.json()) as RawPosition[];
    if (!Array.isArray(data)) throw new Error("ISS track returned no list");
    const points: TrackPoint[] = data
      .map((p) => ({
        t: new Date(Number(p.timestamp) * 1000).toISOString(),
        lat: Number(p.latitude),
        lon: Number(p.longitude),
        altitudeKm: Number(p.altitude),
        speedKmh: Number(p.velocity),
      }))
      .filter(
        (p) =>
          [p.lat, p.lon, p.altitudeKm, p.speedKmh].every(Number.isFinite) &&
          Math.abs(p.lat) <= 90 &&
          Math.abs(p.lon) <= 180
      )
      .sort((a, b) => a.t.localeCompare(b.t));
    if (points.length < 2) throw new Error("ISS track returned too few positions");

    return {
      kind: "iss-track",
      points,
      source: "Where the ISS at?",
      url: `${ISS_URL}/positions`,
      fetchedAt: new Date().toISOString(),
    };
  });
}
