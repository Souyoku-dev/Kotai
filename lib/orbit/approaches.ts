// lib/orbit/approaches.ts
// Close approaches to Earth in the next 30 days within 0.05 au, from the JPL
// Close-Approach Data API (no key, cached 6 h), plus the week ahead from our
// existing NASA NeoWs feed (key stays on the server). JPL is the main list;
// NeoWs adds size and hazard flags and any object JPL did not list.

import { cached } from "@/lib/sources/cache";
import { loadNeoFeed } from "@/lib/sources/neows";
import { AU_KM } from "./kepler";
import type { CloseApproach, SourceStatus } from "./types";

const CAD_URL =
  "https://ssd-api.jpl.nasa.gov/cad.api?date-min=now&date-max=%2B30&dist-max=0.05&sort=date&fullname=true&diameter=true";
const NEOWS_PUBLIC_URL = "https://api.nasa.gov/#neows";
const TTL_MS = 6 * 3_600_000;
const TIMEOUT_MS = 15_000;
const MAX_AU = 0.05;

interface CadResponse {
  fields?: string[];
  data?: (string | null)[][];
  message?: string;
}

const jdToIso = (jd: number) => new Date((jd - 2_440_587.5) * 86_400_000).toISOString();

/** Strips brackets and spaces so "(2026 VL8)" and "2026 VL8" match. */
export const normDes = (s: string) => s.replace(/[()]/g, "").replace(/\s+/g, " ").trim().toUpperCase();

async function loadCad(): Promise<{ list: CloseApproach[]; fetchedAt: string }> {
  return cached("cad:30d", TTL_MS, async () => {
    const res = await fetch(CAD_URL, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as CadResponse;
    const fetchedAt = new Date().toISOString();
    if (!Array.isArray(body.fields)) throw new Error(body.message ?? "no data in the answer");
    const f = body.fields;
    const col = (row: (string | null)[], name: string) => row[f.indexOf(name)] ?? null;
    const list = (body.data ?? []).flatMap((row): CloseApproach[] => {
      const des = col(row, "des");
      const jd = Number(col(row, "jd"));
      const dist = Number(col(row, "dist"));
      const v = Number(col(row, "v_rel"));
      if (!des || !Number.isFinite(jd) || !Number.isFinite(dist)) return [];
      const h = Number(col(row, "h"));
      const diam = Number(col(row, "diameter")); // km, only when JPL knows it
      const full = (col(row, "fullname") ?? "").trim();
      return [
        {
          id: des,
          name: full.startsWith("(") && full.endsWith(")") ? full.slice(1, -1) : full || des,
          timeUtc: jdToIso(jd),
          distAu: dist,
          distKm: dist * AU_KM,
          vRelKms: Number.isFinite(v) ? v : NaN,
          h: Number.isFinite(h) ? h : undefined,
          diameterM: Number.isFinite(diam) && diam > 0 ? [diam * 1000, diam * 1000] : undefined,
          source: "JPL CAD",
          sourceUrl: CAD_URL,
          fetchedAt,
        },
      ];
    });
    return { list, fetchedAt };
  });
}

interface RawNeoApproach {
  name?: string;
  absolute_magnitude_h?: number;
  is_potentially_hazardous_asteroid?: boolean;
  estimated_diameter?: { meters?: { estimated_diameter_min?: number; estimated_diameter_max?: number } };
  close_approach_data?: {
    epoch_date_close_approach?: number;
    orbiting_body?: string;
    miss_distance?: { astronomical?: string; kilometers?: string };
    relative_velocity?: { kilometers_per_second?: string };
  }[];
}

async function loadNeows(): Promise<{ list: CloseApproach[]; fetchedAt: string }> {
  const feed = (await loadNeoFeed()) as { near_earth_objects?: Record<string, RawNeoApproach[]> };
  const fetchedAt = new Date().toISOString();
  const list = Object.values(feed.near_earth_objects ?? {})
    .flat()
    .flatMap((o): CloseApproach[] => {
      const ca = o.close_approach_data?.[0];
      if (!o.name || !ca || ca.orbiting_body !== "Earth") return [];
      const au = Number(ca.miss_distance?.astronomical);
      const t = Number(ca.epoch_date_close_approach);
      if (!Number.isFinite(au) || !Number.isFinite(t) || au > MAX_AU) return [];
      const dMin = o.estimated_diameter?.meters?.estimated_diameter_min;
      const dMax = o.estimated_diameter?.meters?.estimated_diameter_max;
      const name = o.name.trim();
      // "477519 (2010 HG20)" → id "2010 HG20"; "(2026 VL8)" → "2026 VL8".
      const inner = /\(([^)]+)\)/.exec(name)?.[1];
      return [
        {
          id: inner ?? name,
          name: name.startsWith("(") && name.endsWith(")") ? name.slice(1, -1) : name,
          timeUtc: new Date(t).toISOString(),
          distAu: au,
          distKm: Number(ca.miss_distance?.kilometers) || au * AU_KM,
          vRelKms: Number(ca.relative_velocity?.kilometers_per_second),
          h: o.absolute_magnitude_h,
          diameterM: dMin != null && dMax != null ? [dMin, dMax] : undefined,
          hazardous: o.is_potentially_hazardous_asteroid === true,
          source: "NASA NeoWs",
          sourceUrl: NEOWS_PUBLIC_URL,
          fetchedAt,
        },
      ];
    });
  return { list, fetchedAt };
}

export async function loadApproaches(): Promise<{ approaches: CloseApproach[]; sources: SourceStatus[] }> {
  const [cad, neows] = await Promise.allSettled([loadCad(), loadNeows()]);
  const sources: SourceStatus[] = [
    cad.status === "fulfilled"
      ? { id: "cad", name: "JPL Close-Approach Data", url: CAD_URL, ok: true, fetchedAt: cad.value.fetchedAt, count: cad.value.list.length }
      : { id: "cad", name: "JPL Close-Approach Data", url: CAD_URL, ok: false, fetchedAt: null, error: String((cad.reason as Error)?.message ?? cad.reason) },
    neows.status === "fulfilled"
      ? { id: "neows", name: "NASA NeoWs", url: NEOWS_PUBLIC_URL, ok: true, fetchedAt: neows.value.fetchedAt, count: neows.value.list.length }
      : { id: "neows", name: "NASA NeoWs", url: NEOWS_PUBLIC_URL, ok: false, fetchedAt: null, error: String((neows.reason as Error)?.message ?? neows.reason) },
  ];

  const merged = new Map<string, CloseApproach>();
  if (cad.status === "fulfilled") for (const a of cad.value.list) merged.set(normDes(a.id), a);
  if (neows.status === "fulfilled") {
    for (const n of neows.value.list) {
      const key = normDes(n.id);
      const hit = merged.get(key);
      if (hit) {
        // Keep JPL's time and distance; borrow NeoWs's size and hazard flag.
        merged.set(key, { ...hit, diameterM: hit.diameterM ?? n.diameterM, hazardous: n.hazardous });
      } else {
        merged.set(key, n);
      }
    }
  }
  const now = Date.now();
  const approaches = [...merged.values()]
    .filter((a) => Date.parse(a.timeUtc) >= now - 3_600_000)
    .sort((a, b) => a.timeUtc.localeCompare(b.timeUtc));
  return { approaches, sources };
}
