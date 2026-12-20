// lib/sources/types.ts
export interface Fact {
  id: string;        // placeholder — runFetcher renumbers to F1..Fn
  label: string;     // MUST NOT contain digits (use letters A/B/C)
  value: string;     // may contain digits — that's what slots are for
  unit?: string;
  source: string;
  url: string;       // PUBLIC url only — never include an API key
  fetchedAt: string; // ISO timestamp
  raw?: number;      // the same number as `value`, unformatted (for charts)
  rawDate?: string;  // ISO date for date facts (for charts)
  mediaType?: string; // "image" or "video" for media facts
}

export type Topic = "iss" | "asteroids" | "launches" | "apod";

// Chart-only data. Never shown to the Explainer and never put into an answer:
// the Charter uses it to draw charts beside a verified answer.
export interface TrackPoint {
  t: string; // ISO time of the position
  lat: number;
  lon: number;
  altitudeKm: number;
  speedKmh: number;
}

interface SeriesBase {
  source: string;
  url: string; // PUBLIC url only
  fetchedAt: string;
}

export type CountKey = "neo-per-day" | "neo-hazard" | "launch-providers";

export type Series =
  | (SeriesBase & { kind: "iss-track"; points: TrackPoint[] })
  | (SeriesBase & { kind: "counts"; key: CountKey; items: { label: string; value: number }[] });
