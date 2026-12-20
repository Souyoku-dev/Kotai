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
