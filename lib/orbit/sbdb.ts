// lib/orbit/sbdb.ts
// Asteroid and comet orbital elements from the JPL Small-Body Database Query
// API (no key). Three queries, each cached for 24 h and reported on its own so
// one failure never hides the others:
//   - near-Earth objects with H < 22, brightest first, capped at 2,000
//   - main-belt asteroids with H < 11, brightest first, capped at 1,500
//     (Ceres, Vesta, Pallas, Hygiea and the other large named ones come first)
//   - comets with perihelion within a year of today and q < 5 au

import { cached } from "@/lib/sources/cache";
import { elementsFromMeanAnomaly, julianDay } from "./kepler";
import type { SmallBody, SmallBodyGroup, SourceStatus } from "./types";

const API = "https://ssd-api.jpl.nasa.gov/sbdb_query.api";
const DAY_MS = 86_400_000;
const TTL_MS = DAY_MS;
const TIMEOUT_MS = 20_000;

export const NEO_CAP = 2000;
export const MAIN_BELT_CAP = 1500;
export const COMET_CAP = 150;

interface SbdbQueryResponse {
  fields?: string[];
  data?: (string | null)[][];
  count?: number;
  message?: string;
}

function queryUrl(params: Record<string, string>): string {
  const qs = new URLSearchParams(params);
  return `${API}?${qs.toString()}`;
}

const ASTEROID_FIELDS = "full_name,pdes,name,a,e,i,om,w,ma,epoch,H,diameter,pha,class";
const COMET_FIELDS = "full_name,pdes,name,e,q,i,om,w,tp,epoch,M1,class";

async function runQuery(url: string): Promise<{ rows: Record<string, string | null>[]; count: number }> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = (await res.json()) as SbdbQueryResponse;
  if (!Array.isArray(body.fields) || !Array.isArray(body.data)) {
    throw new Error(body.message ? String(body.message) : "no data in the answer");
  }
  const fields = body.fields;
  const rows = body.data.map((row) => {
    const o: Record<string, string | null> = {};
    fields.forEach((f, k) => (o[f] = row[k] ?? null));
    return o;
  });
  return { rows, count: Number(body.count ?? rows.length) };
}

const num = (v: string | null | undefined): number | undefined => {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/** "     1 Ceres (A801 AA)" → "1 Ceres"; "       (2023 VF3)" → "2023 VF3". */
export function displayName(fullName: string | null, pdes: string | null): string {
  const f = (fullName ?? "").trim();
  if (!f) return pdes ?? "Unknown";
  if (f.startsWith("(") && f.endsWith(")")) return f.slice(1, -1);
  // Numbered and named asteroid: drop the provisional designation in brackets.
  const m = /^(\d+\s+[^()]+?)\s*\([^)]*\)$/.exec(f);
  if (m) return m[1].trim();
  return f;
}

function asteroidFromRow(row: Record<string, string | null>, group: SmallBodyGroup, url: string, fetchedAt: string): SmallBody | null {
  const a = num(row.a), e = num(row.e), i = num(row.i), om = num(row.om), w = num(row.w);
  const ma = num(row.ma), epoch = num(row.epoch);
  if ([a, e, i, om, w, ma, epoch].some((v) => v === undefined)) return null;
  if (!(a! > 0) || !(e! >= 0 && e! < 1)) return null;
  const pha = row.pha === "Y";
  const diameter = num(row.diameter);
  return {
    id: row.pdes ?? displayName(row.full_name, null),
    name: displayName(row.full_name, row.pdes),
    group: group === "neo" && pha ? "pha" : group,
    el: elementsFromMeanAnomaly(a!, e!, i!, om!, w!, ma!, epoch!),
    H: num(row.H),
    diameterKm: diameter,
    orbitClass: row.class ?? undefined,
    source: "JPL Small-Body Database",
    sourceUrl: url,
    fetchedAt,
  };
}

function cometFromRow(row: Record<string, string | null>, url: string, fetchedAt: string): SmallBody | null {
  const e = num(row.e), q = num(row.q), i = num(row.i), om = num(row.om), w = num(row.w);
  const tp = num(row.tp), epoch = num(row.epoch);
  if ([e, q, i, om, w, tp, epoch].some((v) => v === undefined)) return null;
  if (!(q! > 0) || !(e! >= 0)) return null;
  return {
    id: row.pdes ?? displayName(row.full_name, null),
    name: displayName(row.full_name, row.pdes),
    group: "comet",
    el: { e: e!, q: q!, i: i!, om: om!, w: w!, tp: tp!, epoch: epoch! },
    M1: num(row.M1),
    orbitClass: row.class ?? undefined,
    source: "JPL Small-Body Database",
    sourceUrl: url,
    fetchedAt,
  };
}

type Part = { bodies: SmallBody[]; status: SourceStatus };

async function loadPart(
  id: string,
  name: string,
  url: string,
  map: (row: Record<string, string | null>, fetchedAt: string) => SmallBody | null,
): Promise<Part> {
  try {
    const part = await cached(`sbdb:${id}`, TTL_MS, async () => {
      const { rows } = await runQuery(url);
      const fetchedAt = new Date().toISOString();
      const bodies = rows.map((r) => map(r, fetchedAt)).filter((b): b is SmallBody => b !== null);
      if (bodies.length === 0) throw new Error("no usable orbits in the answer");
      return { bodies, fetchedAt };
    });
    return {
      bodies: part.bodies,
      status: { id, name, url, ok: true, fetchedAt: part.fetchedAt, count: part.bodies.length },
    };
  } catch (err) {
    return {
      bodies: [],
      status: { id, name, url, ok: false, fetchedAt: null, error: err instanceof Error ? err.message : String(err) },
    };
  }
}

export async function loadSmallBodies(): Promise<{ bodies: SmallBody[]; sources: SourceStatus[] }> {
  const neoUrl = queryUrl({
    fields: ASTEROID_FIELDS,
    "sb-group": "neo",
    "sb-kind": "a",
    "sb-cdata": JSON.stringify({ AND: ["H|LT|22"] }),
    sort: "H",
    limit: String(NEO_CAP),
  });
  const mainUrl = queryUrl({
    fields: ASTEROID_FIELDS,
    "sb-class": "MBA",
    "sb-cdata": JSON.stringify({ AND: ["H|LT|11"] }),
    sort: "H",
    limit: String(MAIN_BELT_CAP),
  });
  // A one-year window either side of today, rounded to the day so the URL
  // (and the cache key behind it) stays the same all day.
  const today = Math.floor(julianDay(Date.now()) - 0.5) + 0.5;
  const cometUrl = queryUrl({
    fields: COMET_FIELDS,
    "sb-kind": "c",
    "sb-cdata": JSON.stringify({ AND: [`tp|RG|${today - 365}|${today + 365}`, "q|LT|5"] }),
    sort: "tp",
    limit: String(COMET_CAP),
  });

  const [neo, main, comets] = await Promise.all([
    loadPart("sbdb-neo", "JPL SBDB · near-Earth asteroids (H < 22)", neoUrl, (r, t) => asteroidFromRow(r, "neo", neoUrl, t)),
    loadPart("sbdb-main", "JPL SBDB · main-belt asteroids (H < 11)", mainUrl, (r, t) => asteroidFromRow(r, "main", mainUrl, t)),
    loadPart("sbdb-comets", "JPL SBDB · comets near perihelion", cometUrl, (r, t) => cometFromRow(r, cometUrl, t)),
  ]);

  return {
    bodies: [...main.bodies, ...neo.bodies, ...comets.bodies],
    sources: [neo.status, main.status, comets.status],
  };
}

/** One object's orbit from the SBDB lookup API (used for meteor shower parents). */
export async function loadSingleOrbit(designation: string, label: string): Promise<SmallBody | null> {
  const url = `https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=${encodeURIComponent(designation)}`;
  return cached(`sbdb-one:${designation}`, TTL_MS, async () => {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as {
      object?: { fullname?: string; des?: string; kind?: string };
      orbit?: { epoch?: string; elements?: { name: string; value: string | null }[] };
    };
    const els = new Map((body.orbit?.elements ?? []).map((x) => [x.name, num(x.value)]));
    const e = els.get("e"), q = els.get("q"), i = els.get("i"), om = els.get("om"), w = els.get("w");
    const tp = els.get("tp"), epoch = num(body.orbit?.epoch);
    if ([e, q, i, om, w, tp, epoch].some((v) => v === undefined)) throw new Error("orbit incomplete");
    const kind = body.object?.kind ?? "";
    return {
      id: body.object?.des ?? designation,
      name: body.object?.fullname?.trim() || label,
      group: kind.startsWith("c") ? "comet" : "neo",
      el: { e: e!, q: q!, i: i!, om: om!, w: w!, tp: tp!, epoch: epoch! },
      source: "JPL Small-Body Database",
      sourceUrl: url,
      fetchedAt: new Date().toISOString(),
    } satisfies SmallBody;
  }).catch(() => null);
}
