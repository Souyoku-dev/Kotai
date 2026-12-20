// lib/sources/iss.ts
import type { Fact } from "./types";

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
