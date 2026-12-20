// lib/agents/charter.ts
// Charter agent: turns verified facts into chart specs. Plain code, no LLM.
// Every value comes from a fact's `raw` / `rawDate` / `value`; nothing is invented.
// Facts are found by label, because the Fetcher renumbers ids to F1..Fn.
import type { Fact, Topic } from "../sources/types";

export type ChartBar = {
  label: string;
  value: number;
  factId: string; // a fact id, or "constant:<name>" for a fixed reference value
  highlight?: boolean;
};

export type TimelineItem = {
  label: string;
  date: string; // ISO
  factId: string;
  isro?: boolean;
};

export type Chart =
  | { kind: "bar"; title: string; unit: string; source: string; bars: ChartBar[] }
  | {
      kind: "iss-map";
      title: string;
      lat: number;
      lon: number;
      altitudeKm: number;
      speedKmh: number;
      factIds: string[];
    }
  | { kind: "timeline"; title: string; source: string; items: TimelineItem[] }
  | {
      kind: "image";
      title: string;
      src: string;
      caption: string;
      credit: string;
      factId: string;
      mediaType?: "image" | "video";
    };

// Average Earth–Moon distance. A fixed reference, not fetched data, and
// always labelled as a constant in the chart.
export const MOON_DISTANCE_KM = 384400;
export const MOON_FACT_ID = "constant:moon-distance";

const ROLES = ["Closest", "Fastest", "Biggest"] as const;
const LAUNCH_LETTERS = ["A", "B", "C"] as const;

function byLabel(facts: Fact[], label: string): Fact | undefined {
  return facts.find((f) => f.label === label);
}

function rawOf(f: Fact | undefined): number | null {
  return f && typeof f.raw === "number" && Number.isFinite(f.raw) ? f.raw : null;
}

function asteroidCharts(facts: Fact[]): Chart[] {
  const charts: Chart[] = [];
  const missBars: ChartBar[] = [];
  const speedBars: ChartBar[] = [];

  for (const role of ROLES) {
    const name = byLabel(facts, `${role} asteroid name`)?.value;
    if (!name) continue;
    const label = `${role}: ${name}`;

    const miss = byLabel(facts, `${role} asteroid miss distance`);
    const missRaw = rawOf(miss);
    if (miss && missRaw != null) {
      missBars.push({ label, value: missRaw, factId: miss.id, highlight: role === "Closest" });
    }

    const vel = byLabel(facts, `${role} asteroid relative velocity`);
    const velRaw = rawOf(vel);
    if (vel && velRaw != null) {
      speedBars.push({ label, value: velRaw, factId: vel.id, highlight: role === "Closest" });
    }
  }

  const source = facts.find((f) => f.label.endsWith("asteroid name"))?.source ?? "NASA NeoWs";

  if (missBars.length > 0) {
    charts.push({
      kind: "bar",
      title: "Miss distance this week",
      unit: "km",
      source,
      bars: [
        ...missBars,
        { label: "Moon's distance (constant)", value: MOON_DISTANCE_KM, factId: MOON_FACT_ID },
      ],
    });
  }
  if (speedBars.length > 0) {
    charts.push({ kind: "bar", title: "Speed (km/h)", unit: "km/h", source, bars: speedBars });
  }
  return charts;
}

function issChart(facts: Fact[]): Chart[] {
  const lat = byLabel(facts, "ISS latitude");
  const lon = byLabel(facts, "ISS longitude");
  const alt = byLabel(facts, "ISS altitude");
  const vel = byLabel(facts, "ISS velocity");
  const [la, lo, al, ve] = [rawOf(lat), rawOf(lon), rawOf(alt), rawOf(vel)];
  if (!lat || !lon || !alt || !vel || la == null || lo == null || al == null || ve == null) {
    return [];
  }
  return [
    {
      kind: "iss-map",
      title: "Where the ISS is now",
      lat: la,
      lon: lo,
      altitudeKm: al,
      speedKmh: ve,
      factIds: [lat.id, lon.id, alt.id, vel.id],
    },
  ];
}

function launchChart(facts: Fact[]): Chart[] {
  const items: TimelineItem[] = [];
  for (const L of LAUNCH_LETTERS) {
    const name = byLabel(facts, `Launch ${L} name`)?.value;
    const date = byLabel(facts, `Launch ${L} date`);
    if (!name || !date?.rawDate) continue;
    const provider = byLabel(facts, `Launch ${L} provider`)?.value ?? "";
    items.push({
      label: name,
      date: date.rawDate,
      factId: date.id,
      isro: provider.toLowerCase().includes("indian space research"),
    });
  }

  const isroName = byLabel(facts, "Next ISRO launch name")?.value;
  const isroDate = byLabel(facts, "Next ISRO launch date");
  if (isroName && isroDate?.rawDate) {
    const already = items.find((i) => i.label === isroName && i.date === isroDate.rawDate);
    if (already) already.isro = true;
    else items.push({ label: isroName, date: isroDate.rawDate, factId: isroDate.id, isro: true });
  }

  if (items.length === 0) return [];
  items.sort((a, b) => a.date.localeCompare(b.date));
  const source = byLabel(facts, "Launch A name")?.source ?? "The Space Devs";
  return [{ kind: "timeline", title: "Next launches", source, items }];
}

function apodChart(facts: Fact[]): Chart[] {
  const img = byLabel(facts, "Picture of the day image");
  if (!img?.value) return [];
  const title = byLabel(facts, "Picture of the day title")?.value;
  const date = byLabel(facts, "Picture of the day date")?.value;
  return [
    {
      kind: "image",
      title: "NASA picture of the day",
      src: img.value,
      caption: [title, date].filter(Boolean).join(" · "),
      credit: img.source,
      factId: img.id,
      mediaType: img.mediaType === "video" ? "video" : "image",
    },
  ];
}

export function buildCharts(topics: Topic[], facts: Fact[]): Chart[] {
  const charts: Chart[] = [];
  if (topics.includes("asteroids")) charts.push(...asteroidCharts(facts));
  if (topics.includes("iss")) charts.push(...issChart(facts));
  if (topics.includes("launches")) charts.push(...launchChart(facts));
  if (topics.includes("apod")) charts.push(...apodChart(facts));
  return charts;
}
