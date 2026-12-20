// lib/orbit/celestrak.ts
// Satellite element sets from CelesTrak's GP API in OMM JSON (no key). Groups:
// space stations, the brightest ("visual"), GPS and Starlink (capped at 500).
// Cached 2 h; positions are worked out in the browser with SGP4 (satellite.js).

import { cached } from "@/lib/sources/cache";
import type { OmmRecord, SatelliteRecord, SatGroup, SourceStatus } from "./types";

const BASE = "https://celestrak.org/NORAD/elements/gp.php";
const TTL_MS = 2 * 3_600_000;
const TIMEOUT_MS = 20_000;
export const STARLINK_CAP = 500;

const GROUPS: { group: SatGroup; label: string; cap?: number }[] = [
  { group: "stations", label: "CelesTrak · Space stations" },
  { group: "visual", label: "CelesTrak · 100 brightest" },
  { group: "gps-ops", label: "CelesTrak · GPS operational" },
  { group: "starlink", label: "CelesTrak · Starlink", cap: STARLINK_CAP },
];

const groupUrl = (group: SatGroup) => `${BASE}?GROUP=${group}&FORMAT=json`;

const NUM_FIELDS = [
  "MEAN_MOTION",
  "ECCENTRICITY",
  "INCLINATION",
  "RA_OF_ASC_NODE",
  "ARG_OF_PERICENTER",
  "MEAN_ANOMALY",
  "NORAD_CAT_ID",
  "BSTAR",
  "MEAN_MOTION_DOT",
  "MEAN_MOTION_DDOT",
] as const;

function toOmm(raw: Record<string, unknown>): OmmRecord | null {
  if (typeof raw.OBJECT_NAME !== "string" || typeof raw.EPOCH !== "string") return null;
  for (const k of NUM_FIELDS) if (!Number.isFinite(Number(raw[k]))) return null;
  return {
    OBJECT_NAME: raw.OBJECT_NAME.trim(),
    OBJECT_ID: String(raw.OBJECT_ID ?? ""),
    EPOCH: raw.EPOCH,
    MEAN_MOTION: Number(raw.MEAN_MOTION),
    ECCENTRICITY: Number(raw.ECCENTRICITY),
    INCLINATION: Number(raw.INCLINATION),
    RA_OF_ASC_NODE: Number(raw.RA_OF_ASC_NODE),
    ARG_OF_PERICENTER: Number(raw.ARG_OF_PERICENTER),
    MEAN_ANOMALY: Number(raw.MEAN_ANOMALY),
    EPHEMERIS_TYPE: 0,
    CLASSIFICATION_TYPE: "U",
    NORAD_CAT_ID: Number(raw.NORAD_CAT_ID),
    ELEMENT_SET_NO: Number(raw.ELEMENT_SET_NO) || 999,
    REV_AT_EPOCH: Number(raw.REV_AT_EPOCH) || 0,
    BSTAR: Number(raw.BSTAR),
    MEAN_MOTION_DOT: Number(raw.MEAN_MOTION_DOT),
    MEAN_MOTION_DDOT: Number(raw.MEAN_MOTION_DDOT),
  };
}

function loadGroup(group: SatGroup, cap?: number) {
  return cached(`celestrak:${group}`, TTL_MS, async () => {
    const url = groupUrl(group);
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    // CelesTrak answers plain text (not JSON) when a group is unknown or rate limited.
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(text.slice(0, 120) || "answer was not JSON");
    }
    if (!Array.isArray(data)) throw new Error("answer was not a list");
    const fetchedAt = new Date().toISOString();
    const omms = data.map((r) => toOmm(r as Record<string, unknown>)).filter((r): r is OmmRecord => r !== null);
    return { omms: cap ? omms.slice(0, cap) : omms, fetchedAt, url };
  });
}

export async function loadSatellites(): Promise<{ satellites: SatelliteRecord[]; sources: SourceStatus[] }> {
  const results = await Promise.allSettled(GROUPS.map((g) => loadGroup(g.group, g.cap)));
  const seen = new Set<number>();
  const satellites: SatelliteRecord[] = [];
  const sources: SourceStatus[] = results.map((r, i) => {
    const g = GROUPS[i];
    if (r.status === "rejected") {
      return { id: `celestrak-${g.group}`, name: g.label, url: groupUrl(g.group), ok: false, fetchedAt: null, error: String((r.reason as Error)?.message ?? r.reason) };
    }
    let count = 0;
    for (const omm of r.value.omms) {
      // A satellite can sit in two groups (the ISS is in stations and visual): keep the first.
      if (seen.has(omm.NORAD_CAT_ID)) continue;
      seen.add(omm.NORAD_CAT_ID);
      satellites.push({ omm, group: g.group, source: g.label, sourceUrl: r.value.url, fetchedAt: r.value.fetchedAt });
      count++;
    }
    return { id: `celestrak-${g.group}`, name: g.label, url: r.value.url, ok: true, fetchedAt: r.value.fetchedAt, count };
  });
  return { satellites, sources };
}
