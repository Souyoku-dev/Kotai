// lib/sources/types.ts
export interface Fact {
  id: string;        // placeholder — runFetcher renumbers to F1..Fn
  label: string;     // MUST NOT contain digits (use letters A/B/C)
  value: string;     // may contain digits — that's what slots are for
  unit?: string;
  source: string;
  url: string;       // PUBLIC url only — never include an API key
  fetchedAt: string; // ISO timestamp
}

export type Topic = "iss" | "asteroids" | "launches" | "apod";
