// lib/agents/charter.ts
// Charter agent: picks the charts that fit the question and builds them from
// verified facts and chart series. Plain code, no LLM.
// Every live value comes from a fact's `raw` / `rawDate` / `value` or from a
// fetched series; reference values are fixed, labelled and sourced; nothing is invented.
// Facts are found by label, because the Fetcher renumbers ids to F1..Fn.
import type { Fact, Series, Topic } from "../sources/types";

export type ChartSource = {
  name: string;
  fetchedAt?: string; // ISO, for live data
  url?: string;
  reference?: boolean; // a fixed reference value, not live data
};

export type ChartChip = { label: string; value: string };

export type ChartBar = {
  label: string;
  value: number;
  // a fact id, "constant:<name>" for a fixed reference value, or "series:<key>"
  factId: string;
  highlight?: boolean;
};

export type TimelineItem = {
  label: string;
  date: string; // ISO
  factId: string;
  isro?: boolean;
};

type Common = {
  title: string;
  takeaway?: string; // one line, computed here from the data
  sources: ChartSource[];
  chips?: ChartChip[];
};

export type Chart =
  | (Common & { kind: "bar"; unit: string; bars: ChartBar[]; scale?: "log" | "linear" })
  | (Common & { kind: "column"; unit: string; bars: ChartBar[] })
  | (Common & { kind: "donut"; unit: string; slices: ChartBar[] })
  | (Common & {
      kind: "gauge";
      unit: string;
      value: number;
      factId: string;
      label: string;
      refs: ChartBar[];
    })
  | (Common & {
      kind: "iss-map";
      lat: number;
      lon: number;
      altitudeKm: number;
      speedKmh: number;
      factIds: string[];
      track: { lat: number; lon: number; t: string }[];
    })
  | (Common & { kind: "timeline"; items: TimelineItem[] })
  | (Common & {
      kind: "image";
      src: string;
      caption: string;
      credit: string;
      factId: string;
      mediaType?: "image" | "video";
    });

export const MAX_CHARTS = 3;

// ---------- reference values (fixed, never mixed up with live facts) ----------

type Reference = { id: string; label: string; value: number; source: string; url: string };

export const REFERENCES = {
  moon: {
    id: "constant:moon-distance",
    label: "Moon's average distance",
    value: 384400,
    source: "NASA Moon Fact Sheet",
    url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html",
  },
  earthRadius: {
    id: "constant:earth-radius",
    label: "Earth's mean radius",
    value: 6371,
    source: "NASA Moon Fact Sheet (Earth mean radius)",
    url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html",
  },
  sound: {
    id: "constant:speed-of-sound",
    label: "Speed of sound (air, 20 °C)",
    value: 1235,
    source: "Wikipedia, Speed of sound",
    url: "https://en.wikipedia.org/wiki/Speed_of_sound",
  },
  jet: {
    id: "constant:passenger-jet",
    label: "Passenger jet, cruising",
    value: 900,
    source: "Wikipedia, Cruise (aeronautics)",
    url: "https://en.wikipedia.org/wiki/Cruise_(aeronautics)",
  },
  karman: {
    id: "constant:karman-line",
    label: "Kármán line (edge of space)",
    value: 100,
    source: "Wikipedia, Kármán line (FAI definition)",
    url: "https://en.wikipedia.org/wiki/K%C3%A1rm%C3%A1n_line",
  },
} satisfies Record<string, Reference>;

// Kept for older imports.
export const MOON_DISTANCE_KM = REFERENCES.moon.value;
export const MOON_FACT_ID = REFERENCES.moon.id;

function refSource(r: Reference): ChartSource {
  return { name: r.source, url: r.url, reference: true };
}

function refBar(r: Reference): ChartBar {
  return { label: `${r.label} (reference)`, value: r.value, factId: r.id };
}

// ---------- helpers ----------

const ROLES = ["Closest", "Fastest", "Biggest"] as const;
const LAUNCH_LETTERS = ["A", "B", "C"] as const;
const fmt = new Intl.NumberFormat("en-IN");

function byLabel(facts: Fact[], label: string): Fact | undefined {
  return facts.find((f) => f.label === label);
}

function rawOf(f: Fact | undefined): number | null {
  return f && typeof f.raw === "number" && Number.isFinite(f.raw) ? f.raw : null;
}

function factSource(f: Fact): ChartSource {
  return { name: f.source, fetchedAt: f.fetchedAt, url: f.url };
}

function seriesSource(s: Series): ChartSource {
  return { name: s.source, fetchedAt: s.fetchedAt, url: s.url };
}

function counts(series: Series[], key: string) {
  return series.find(
    (s): s is Extract<Series, { kind: "counts" }> => s.kind === "counts" && s.key === key
  );
}

// "22×" for big ratios, "2.4×" for small ones.
function times(ratio: number): string {
  return ratio >= 10 ? `${Math.round(ratio)}×` : `${ratio.toFixed(1)}×`;
}

function dayLabel(isoDay: string): string {
  const d = new Date(`${isoDay}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDay;
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function dateLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBD";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function coord(value: number, pos: string, neg: string): string {
  return `${fmt.format(Math.abs(Number(value.toFixed(1))))}° ${value >= 0 ? pos : neg}`;
}

// ---------- what is the question asking about the ISS? ----------

export type IssIntent = "position" | "speed" | "altitude";

export function issIntents(question: string): IssIntent[] {
  const q = question.toLowerCase();
  const out: IssIntent[] = [];
  if (/\b(where|position|location|located|over|track|path|map|latitude|longitude)\b/.test(q)) {
    out.push("position");
  }
  if (/\b(fast|faster|speed|speeds|velocity|quick|quickly|km\/h|kmph|mph)\b/.test(q)) {
    out.push("speed");
  }
  if (/\b(high|higher|height|altitude|elevation|how far up|far above)\b/.test(q)) {
    out.push("altitude");
  }
  return out.length > 0 ? out : ["position"];
}

// ---------- ISS ----------

function issCharts(question: string, facts: Fact[], series: Series[]): Chart[] {
  const lat = byLabel(facts, "ISS latitude");
  const lon = byLabel(facts, "ISS longitude");
  const alt = byLabel(facts, "ISS altitude");
  const vel = byLabel(facts, "ISS velocity");
  const [la, lo, al, ve] = [rawOf(lat), rawOf(lon), rawOf(alt), rawOf(vel)];

  const charts: Chart[] = [];
  for (const intent of issIntents(question)) {
    if (intent === "position" && lat && lon && alt && vel && la != null && lo != null && al != null && ve != null) {
      const track = series.find(
        (s): s is Extract<Series, { kind: "iss-track" }> => s.kind === "iss-track"
      );
      charts.push({
        kind: "iss-map",
        title: "Where the ISS is now",
        takeaway: `Right now it is over ${coord(la, "N", "S")}, ${coord(lo, "E", "W")}, about ${fmt.format(Math.round(al))} km up`,
        lat: la,
        lon: lo,
        altitudeKm: al,
        speedKmh: ve,
        factIds: [lat.id, lon.id, alt.id, vel.id],
        track: (track?.points ?? []).map((p) => ({ lat: p.lat, lon: p.lon, t: p.t })),
        sources: [factSource(lat), ...(track ? [{ ...seriesSource(track), name: `${track.source} (last 90 min track)` }] : [])],
      });
    }

    if (intent === "speed" && vel && ve != null && ve > 0) {
      const chips: ChartChip[] = [];
      const sources = [factSource(vel), refSource(REFERENCES.jet), refSource(REFERENCES.sound)];
      // Orbit time from live speed and altitude: one lap = 2π(R + h) / v.
      if (alt && al != null && al > 0) {
        const minutes = ((2 * Math.PI * (REFERENCES.earthRadius.value + al)) / ve) * 60;
        if (Number.isFinite(minutes) && minutes > 0) {
          chips.push({ label: "1 orbit ≈", value: `${Math.round(minutes)} min` });
          sources.push(refSource(REFERENCES.earthRadius));
        }
      }
      charts.push({
        kind: "bar",
        title: "How fast is that?",
        takeaway: `The ISS is about ${times(ve / REFERENCES.jet.value)} faster than a passenger jet`,
        unit: "km/h",
        scale: "log",
        bars: [
          { label: "ISS: live speed", value: ve, factId: vel.id, highlight: true },
          refBar(REFERENCES.jet),
          refBar(REFERENCES.sound),
        ],
        chips,
        sources,
      });
    }

    if (intent === "altitude" && alt && al != null && al > 0) {
      charts.push({
        kind: "gauge",
        title: "How high is the ISS?",
        takeaway: `The ISS flies about ${times(al / REFERENCES.karman.value)} higher than the edge of space`,
        unit: "km",
        value: al,
        label: "ISS: live altitude",
        factId: alt.id,
        refs: [refBar(REFERENCES.karman)],
        sources: [factSource(alt), refSource(REFERENCES.karman)],
      });
    }
  }
  return charts;
}

// ---------- asteroids ----------

function asteroidCharts(facts: Fact[], series: Series[]): Chart[] {
  const charts: Chart[] = [];

  const missBars: ChartBar[] = [];
  let closestMiss: number | null = null;
  let missSource: Fact | undefined;
  for (const role of ROLES) {
    const name = byLabel(facts, `${role} asteroid name`)?.value;
    if (!name) continue;
    const miss = byLabel(facts, `${role} asteroid miss distance`);
    const missRaw = rawOf(miss);
    if (miss && missRaw != null) {
      missBars.push({ label: `${role}: ${name}`, value: missRaw, factId: miss.id, highlight: role === "Closest" });
      if (role === "Closest") closestMiss = missRaw;
      missSource ??= miss;
    }
  }
  if (missBars.length > 0 && missSource) {
    let takeaway: string | undefined;
    if (closestMiss != null) {
      const ratio = closestMiss / REFERENCES.moon.value;
      takeaway =
        ratio < 1
          ? `The closest one passes nearer than the Moon, at ${
              ratio < 0.01 ? "under 1" : Math.round(ratio * 100)
            }% of its distance`
          : `Even the closest one stays about ${times(ratio)} farther away than the Moon`;
    }
    const bars = [...missBars, refBar(REFERENCES.moon)];
    const values = bars.map((b) => b.value).filter((v) => v > 0);
    // Distances can differ a hundredfold; a log scale keeps the closest one visible.
    const spread = values.length > 1 ? Math.max(...values) / Math.min(...values) : 1;
    charts.push({
      kind: "bar",
      title: "Miss distance vs the Moon",
      takeaway,
      unit: "km",
      scale: spread > 20 ? "log" : "linear",
      bars,
      sources: [factSource(missSource), refSource(REFERENCES.moon)],
    });
  }

  const perDay = counts(series, "neo-per-day");
  if (perDay && perDay.items.length > 0) {
    const busiest = [...perDay.items].sort((a, b) => b.value - a.value)[0];
    charts.push({
      kind: "column",
      title: "Near-Earth objects per day this week",
      takeaway: `Busiest day: ${dayLabel(busiest.label)}, with ${fmt.format(busiest.value)} close approaches`,
      unit: "objects",
      bars: perDay.items.map((d) => ({
        label: dayLabel(d.label),
        value: d.value,
        factId: "series:neo-per-day",
        highlight: d === busiest,
      })),
      sources: [seriesSource(perDay)],
    });
  }

  const hazard = counts(series, "neo-hazard");
  if (hazard) {
    const total = hazard.items.reduce((n, i) => n + i.value, 0);
    const flagged = hazard.items.find((i) => i.label === "Potentially hazardous")?.value ?? 0;
    if (total > 0) {
      charts.push({
        kind: "donut",
        title: "Hazardous or not, this week",
        takeaway:
          flagged === 0
            ? `None of the ${fmt.format(total)} are flagged potentially hazardous`
            : `${fmt.format(flagged)} of ${fmt.format(total)} are flagged potentially hazardous`,
        unit: "objects",
        slices: hazard.items.map((i) => ({
          label: i.label,
          value: i.value,
          factId: "series:neo-hazard",
          highlight: i.label === "Potentially hazardous",
        })),
        sources: [seriesSource(hazard)],
      });
    }
  }

  return charts;
}

// ---------- launches ----------

function launchCharts(facts: Fact[], series: Series[]): Chart[] {
  const charts: Chart[] = [];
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

  const first = byLabel(facts, "Launch A name");
  if (items.length > 0 && first) {
    items.sort((a, b) => a.date.localeCompare(b.date));
    charts.push({
      kind: "timeline",
      title: "Next launches",
      takeaway: `Next up: ${items[0].label}, on ${dateLabel(items[0].date)} (UTC)`,
      items,
      sources: [factSource(first)],
    });
  }

  const providers = counts(series, "launch-providers");
  if (providers && providers.items.length > 0) {
    const total = providers.items.reduce((n, i) => n + i.value, 0);
    const top = providers.items[0];
    const tied = providers.items.filter((i) => i.value === top.value);
    charts.push({
      kind: "bar",
      title: "Who is launching next",
      takeaway:
        tied.length > 1
          ? `${tied.length} providers share the lead, with ${fmt.format(top.value)} each of the next ${fmt.format(total)}`
          : `${top.label} has ${fmt.format(top.value)} of the next ${fmt.format(total)} launches`,
      unit: "launches",
      bars: providers.items.map((p) => ({
        label: p.label,
        value: p.value,
        factId: "series:launch-providers",
        highlight: p.label.toLowerCase().includes("indian space research"),
      })),
      sources: [seriesSource(providers)],
    });
  }
  return charts;
}

// ---------- APOD ----------

function apodCharts(facts: Fact[]): Chart[] {
  const img = byLabel(facts, "Picture of the day image");
  if (!img?.value) return [];
  const title = byLabel(facts, "Picture of the day title")?.value;
  const date = byLabel(facts, "Picture of the day date")?.value;
  return [
    {
      kind: "image",
      title: "NASA picture of the day",
      takeaway: title,
      src: img.value,
      caption: [title, date].filter(Boolean).join(" · "),
      credit: img.source,
      factId: img.id,
      mediaType: img.mediaType === "video" ? "video" : "image",
      sources: [factSource(img)],
    },
  ];
}

// ---------- pick ----------

export function buildCharts(
  question: string,
  topics: Topic[],
  facts: Fact[],
  series: Series[] = []
): Chart[] {
  const perTopic: Chart[][] = [];
  if (topics.includes("iss")) perTopic.push(issCharts(question, facts, series));
  if (topics.includes("asteroids")) perTopic.push(asteroidCharts(facts, series));
  if (topics.includes("launches")) perTopic.push(launchCharts(facts, series));
  if (topics.includes("apod")) perTopic.push(apodCharts(facts));

  // Take each topic's best chart first, then the next ones, up to the cap.
  const out: Chart[] = [];
  for (let round = 0; out.length < MAX_CHARTS; round++) {
    const next = perTopic.map((list) => list[round]).filter((c): c is Chart => Boolean(c));
    if (next.length === 0) break;
    out.push(...next.slice(0, MAX_CHARTS - out.length));
  }
  return out;
}
