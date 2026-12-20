// lib/orbit/showers.ts
// IMO major meteor showers from a local JSON (no network), plus each parent
// body's orbit from the JPL SBDB lookup API when it answers. If JPL fails the
// showers still show, only without the parent orbit line.

import data from "./meteor-showers.json";
import { loadSingleOrbit } from "./sbdb";
import type { MeteorShower, SourceStatus } from "./types";

type RawShower = Omit<MeteorShower, "parentOrbit">;

export const SHOWER_SOURCE = { name: data.source, url: data.sourceUrl };

export async function loadShowers(): Promise<{ showers: MeteorShower[]; sources: SourceStatus[] }> {
  const raw = data.showers as RawShower[];
  const parents = [...new Set(raw.map((s) => s.parent).filter((p): p is string => !!p))];
  const orbits = new Map(
    await Promise.all(
      parents.map(async (p) => [p, await loadSingleOrbit(p, raw.find((s) => s.parent === p)?.parentName ?? p)] as const)
    )
  );
  const showers = raw.map((s) => ({ ...s, parentOrbit: s.parent ? orbits.get(s.parent) ?? null : null }));
  const found = [...orbits.values()].filter(Boolean).length;
  const now = new Date().toISOString();
  return {
    showers,
    sources: [
      { id: "imo", name: "IMO 2026 Meteor Shower Calendar (local copy)", url: data.sourceUrl, ok: true, fetchedAt: now, count: raw.length },
      found > 0
        ? { id: "sbdb-parents", name: "JPL SBDB · shower parent orbits", url: "https://ssd-api.jpl.nasa.gov/sbdb.api", ok: true, fetchedAt: now, count: found }
        : { id: "sbdb-parents", name: "JPL SBDB · shower parent orbits", url: "https://ssd-api.jpl.nasa.gov/sbdb.api", ok: false, fetchedAt: null, error: "no parent orbit could be loaded" },
    ],
  };
}
