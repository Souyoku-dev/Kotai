// lib/sources/launches.ts
import type { Fact, Series } from "./types";
import { cached } from "./cache";

const TIMEOUT_MS = 8000;

function launchesBase(): string {
  const raw = process.env.LAUNCHES_BASE?.trim();
  const base = raw && raw.length > 0 ? raw : "https://ll.thespacedevs.com/2.2.0";
  return base.replace(/\/+$/, "");
}

// Fields read from Launch Library 2 /launch/upcoming results.
interface RawLaunch {
  name?: string | null;
  net?: string | null;
  launch_service_provider?: { name?: string | null } | null;
  pad?: { name?: string | null } | null;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "TBD";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBD";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function isoDate(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

interface LaunchList {
  results?: RawLaunch[];
}

// One request per 30 minutes, shared by the facts and the chart series.
function loadLaunches(): Promise<{ url: string; data: LaunchList }> {
  const url = `${launchesBase()}/launch/upcoming/?limit=10`;
  return cached(`launches:${url}`, 1_800_000, async () => {
    const res = await fetch(url, {
      next: { revalidate: 1800 }, // 30 min — mandatory against 15 req/hour keyless limit
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Launches source failed: HTTP ${res.status}`);
    return { url, data: (await res.json()) as LaunchList };
  });
}

export async function fetchLaunches(): Promise<Fact[]> {
  const { url, data } = await loadLaunches();
  const now = new Date().toISOString();
  const results: RawLaunch[] = data.results ?? [];
  const facts: Fact[] = [];

  if (results.length === 0) {
    facts.push({
      id: "B-launch-none",
      label: "Upcoming launches",
      value: "None listed",
      source: "The Space Devs",
      url,
      fetchedAt: now,
    });
    return facts;
  }

  // Three upcoming launches as A/B/C (letters, never digits)
  const letters = ["A", "B", "C"];
  results.slice(0, 3).forEach((l, i) => {
    const L = letters[i];

    facts.push({
      id: `B-launch-${L}-name`,
      label: `Launch ${L} name`,
      value: String(l?.name ?? "Unnamed launch"),
      source: "The Space Devs",
      url,
      fetchedAt: now,
    });

    facts.push({
      id: `B-launch-${L}-date`,
      label: `Launch ${L} date`,
      value: formatDate(l?.net),
      rawDate: isoDate(l?.net),
      source: "The Space Devs",
      url,
      fetchedAt: now,
    });

    facts.push({
      id: `B-launch-${L}-provider`,
      label: `Launch ${L} provider`,
      value: String(l?.launch_service_provider?.name ?? "Unknown provider"),
      source: "The Space Devs",
      url,
      fetchedAt: now,
    });

    facts.push({
      id: `B-launch-${L}-pad`,
      label: `Launch ${L} pad`,
      value: String(l?.pad?.name ?? "Unknown pad"),
      source: "The Space Devs",
      url,
      fetchedAt: now,
    });
  });

  // Scan ALL 10 results for ISRO
  const isro = results.find((l) =>
    String(l?.launch_service_provider?.name ?? "")
      .toLowerCase()
      .includes("indian space research")
  );

  if (isro) {
    facts.push({
      id: "B-isro-name",
      label: "Next ISRO launch name",
      value: String(isro?.name ?? "Unnamed launch"),
      source: "The Space Devs",
      url,
      fetchedAt: now,
    });
    facts.push({
      id: "B-isro-date",
      label: "Next ISRO launch date",
      value: formatDate(isro?.net),
      rawDate: isoDate(isro?.net),
      source: "The Space Devs",
      url,
      fetchedAt: now,
    });
  } else {
    facts.push({
      id: "B-isro-none",
      label: "ISRO launch in list",
      value: "No",
      source: "The Space Devs",
      url,
      fetchedAt: now,
    });
  }

  return facts;
}

// ---- Chart series from the same response: launches per provider in the next 10 ----
export async function fetchLaunchSeries(): Promise<Series[]> {
  const { url, data } = await loadLaunches();
  const counts = new Map<string, number>();
  for (const l of (data.results ?? []).slice(0, 10)) {
    const name = String(l?.launch_service_provider?.name ?? "Unknown provider");
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  if (counts.size === 0) return [];
  const items = [...counts.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((x, y) => y.value - x.value || x.label.localeCompare(y.label));
  return [
    {
      kind: "counts",
      key: "launch-providers",
      items,
      source: "The Space Devs",
      url,
      fetchedAt: new Date().toISOString(),
    },
  ];
}
