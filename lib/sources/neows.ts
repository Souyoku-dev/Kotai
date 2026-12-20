// lib/sources/neows.ts
import type { Fact, Series } from "./types";
import { cached } from "./cache";

const TIMEOUT_MS = 8000;
const PUBLIC_URL = "https://api.nasa.gov/#neows";

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// Today .. today+6 = 7 days inclusive (NASA's maximum span)
function windowForward(): { start: string; end: string } {
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return { start: ymd(start), end: ymd(end) };
}

// Fields read from NeoWs /feed near-Earth objects. NASA sends numbers as
// strings in some fields, so they are typed loosely and passed through Number().
type NumLike = string | number | null;
interface RawNeo {
  name?: string | null;
  is_potentially_hazardous_asteroid?: boolean | null;
  close_approach_data?: Array<{
    miss_distance?: { kilometers?: NumLike };
    relative_velocity?: { kilometers_per_hour?: NumLike };
  }> | null;
  estimated_diameter?: {
    meters?: { estimated_diameter_min?: NumLike; estimated_diameter_max?: NumLike };
  } | null;
}

interface NeoFeed {
  element_count?: number;
  near_earth_objects?: Record<string, RawNeo[]>;
}

// One request per window per hour, shared by the facts and the chart series.
export function loadNeoFeed(): Promise<NeoFeed> {
  const key = process.env.NASA_API_KEY;
  if (!key) return Promise.reject(new Error("NASA_API_KEY is not set"));

  const { start, end } = windowForward();
  return cached(`neows:${start}:${end}`, 3_600_000, async () => {
    // The key lives in this URL only — never in any fact.
    const requestUrl =
      `https://api.nasa.gov/neo/rest/v1/feed` +
      `?start_date=${start}&end_date=${end}&api_key=${key}`;

    const res = await fetch(requestUrl, {
      next: { revalidate: 3600 }, // 1 h
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`NeoWs source failed: HTTP ${res.status}`);
    return (await res.json()) as NeoFeed;
  });
}

export async function fetchAsteroids(): Promise<Fact[]> {
  const data = await loadNeoFeed();
  const fmt = new Intl.NumberFormat("en-IN");
  const now = new Date().toISOString();

  const objects = Object.values(data.near_earth_objects ?? {}).flat();
  const hazardousCount = objects.filter(
    (o) => o?.is_potentially_hazardous_asteroid === true
  ).length;

  const facts: Fact[] = [
    {
      id: "A-neo-count",
      label: "Near-Earth objects this week",
      value: fmt.format(Number(data.element_count ?? objects.length)),
      raw: Number(data.element_count ?? objects.length),
      source: "NASA NeoWs",
      url: PUBLIC_URL,
      fetchedAt: now,
    },
    {
      id: "A-neo-hazcount",
      label: "Potentially hazardous objects this week",
      value: fmt.format(hazardousCount),
      raw: hazardousCount,
      source: "NASA NeoWs",
      url: PUBLIC_URL,
      fetchedAt: now,
    },
  ];

  const missOf = (o: RawNeo): number | null => {
    const v = o?.close_approach_data?.[0]?.miss_distance?.kilometers;
    return v == null ? null : Number(v);
  };
  const velOf = (o: RawNeo): number | null => {
    const v = o?.close_approach_data?.[0]?.relative_velocity?.kilometers_per_hour;
    return v == null ? null : Number(v);
  };
  const diamMaxOf = (o: RawNeo): number | null => {
    const v = o?.estimated_diameter?.meters?.estimated_diameter_max;
    return v == null ? null : Number(v);
  };

  // Pick three DISTINCT objects: closest, fastest, biggest
  const picked: RawNeo[] = [];
  const choose = (candidate: RawNeo | undefined) => {
    if (candidate && picked.length < 3 && !picked.includes(candidate)) {
      picked.push(candidate);
    }
  };

  const closest = objects
    .map((o) => ({ o, v: missOf(o) }))
    .filter((x): x is { o: RawNeo; v: number } => x.v != null)
    .sort((a, b) => a.v - b.v)[0]?.o;
  choose(closest);

  const fastest = objects
    .filter((o) => !picked.includes(o))
    .map((o) => ({ o, v: velOf(o) }))
    .filter((x): x is { o: RawNeo; v: number } => x.v != null)
    .sort((a, b) => b.v - a.v)[0]?.o;
  choose(fastest);

  const biggest = objects
    .filter((o) => !picked.includes(o))
    .map((o) => ({ o, v: diamMaxOf(o) }))
    .filter((x): x is { o: RawNeo; v: number } => x.v != null)
    .sort((a, b) => b.v - a.v)[0]?.o;
  choose(biggest);

  const letters = ["A", "B", "C"];
  const ROLES = ["Closest", "Fastest", "Biggest"];
  picked.forEach((obj, i) => {
    const L = letters[i];

    facts.push({
      id: `A-neo-${L}-name`,
      label: `${ROLES[i]} asteroid name`,
      value: String(obj.name ?? "Unnamed object"),
      source: "NASA NeoWs",
      url: PUBLIC_URL,
      fetchedAt: now,
    });

    const miss = missOf(obj);
    if (miss != null) {
      facts.push({
        id: `A-neo-${L}-miss`,
        label: `${ROLES[i]} asteroid miss distance`,
        value: fmt.format(Number(miss.toFixed(0))),
        raw: Number(miss.toFixed(0)),
        unit: "km",
        source: "NASA NeoWs",
        url: PUBLIC_URL,
        fetchedAt: now,
      });
    }

    const vel = velOf(obj);
    if (vel != null) {
      facts.push({
        id: `A-neo-${L}-vel`,
        label: `${ROLES[i]} asteroid relative velocity`,
        value: fmt.format(Number(vel.toFixed(0))),
        raw: Number(vel.toFixed(0)),
        unit: "km/h",
        source: "NASA NeoWs",
        url: PUBLIC_URL,
        fetchedAt: now,
      });
    }

    const dMin = obj?.estimated_diameter?.meters?.estimated_diameter_min;
    const dMax = obj?.estimated_diameter?.meters?.estimated_diameter_max;
    if (dMin != null && dMax != null) {
      facts.push({
        id: `A-neo-${L}-diam`,
        label: `${ROLES[i]} asteroid diameter range`,
        value: `${fmt.format(Number(Number(dMin).toFixed(0)))}–${fmt.format(Number(Number(dMax).toFixed(0)))}`,
        raw: Number(Number(dMax).toFixed(0)), // diameter max
        unit: "m",
        source: "NASA NeoWs",
        url: PUBLIC_URL,
        fetchedAt: now,
      });
    }

    facts.push({
      id: `A-neo-${L}-haz`,
      label: `${ROLES[i]} asteroid potentially hazardous`,
      value: obj?.is_potentially_hazardous_asteroid ? "Yes" : "No",
      source: "NASA NeoWs",
      url: PUBLIC_URL,
      fetchedAt: now,
    });
  });

  return facts;
}

// ---- Chart series from the same feed: count per day, hazardous vs not ----
export async function fetchAsteroidSeries(): Promise<Series[]> {
  const data = await loadNeoFeed();
  const fetchedAt = new Date().toISOString();
  const byDay = data.near_earth_objects ?? {};
  const days = Object.keys(byDay)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  const all = days.flatMap((d) => byDay[d] ?? []);
  const hazardous = all.filter((o) => o?.is_potentially_hazardous_asteroid === true).length;

  const base = { source: "NASA NeoWs", url: PUBLIC_URL, fetchedAt };
  const series: Series[] = [];
  if (days.length > 0) {
    series.push({
      ...base,
      kind: "counts",
      key: "neo-per-day",
      items: days.map((d) => ({ label: d, value: (byDay[d] ?? []).length })),
    });
  }
  if (all.length > 0) {
    series.push({
      ...base,
      kind: "counts",
      key: "neo-hazard",
      items: [
        { label: "Potentially hazardous", value: hazardous },
        { label: "Not hazardous", value: all.length - hazardous },
      ],
    });
  }
  return series;
}
