// lib/agents/fetcher.ts
import type { Fact, Topic } from "../sources/types";
import { fetchIss } from "../sources/iss";
import { fetchAsteroids } from "../sources/neows";
import { fetchLaunches } from "../sources/launches";
import { fetchApod } from "../sources/apod";

export const MAX_FACTS = 30;
export const MAX_PER_SOURCE = 14;

export interface FetcherOutput {
  facts: Fact[];
  failedSources: string[];
}

/** Wrap one source so its failure never escapes; also enforce the per-source cap. */
function safe(
  sourceName: string,
  fn: () => Promise<Fact[]>,
  failedSources: string[]
): Promise<Fact[]> {
  return fn()
    .then((facts) => facts.slice(0, MAX_PER_SOURCE))
    .catch((e: unknown) => {
      failedSources.push(
        `${sourceName}: ${(e as Error)?.message ?? "unknown error"}`
      );
      return [] as Fact[];
    });
}

// ---- PART A: Orbital & Near-Earth ----
export async function fetchPartA(
  topics: Topic[],
  failedSources: string[]
): Promise<Fact[]> {
  const tasks: Promise<Fact[]>[] = [];
  if (topics.includes("iss")) tasks.push(safe("iss", fetchIss, failedSources));
  if (topics.includes("asteroids"))
    tasks.push(safe("asteroids", fetchAsteroids, failedSources));
  return (await Promise.all(tasks)).flat();
}

// ---- PART B: Missions & Media ----
export async function fetchPartB(
  topics: Topic[],
  failedSources: string[]
): Promise<Fact[]> {
  const tasks: Promise<Fact[]>[] = [];
  if (topics.includes("launches"))
    tasks.push(safe("launches", fetchLaunches, failedSources));
  if (topics.includes("apod")) tasks.push(safe("apod", fetchApod, failedSources));
  return (await Promise.all(tasks)).flat();
}

// ---- runFetcher ----
export async function runFetcher(topics: Topic[]): Promise<FetcherOutput> {
  const failedSources: string[] = [];

  const [partA, partB] = await Promise.all([
    fetchPartA(topics, failedSources),
    fetchPartB(topics, failedSources),
  ]);

  const merged = [...partA, ...partB].slice(0, MAX_FACTS);
  const facts = merged.map((f, i) => ({ ...f, id: `F${i + 1}` }));

  return { facts, failedSources };
}
