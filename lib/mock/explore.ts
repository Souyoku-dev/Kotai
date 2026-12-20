// Live feed comes from /api/explore; the sample items below are only a fallback.

export type ExploreItemType = "article" | "video" | "other";
export type ExploreSubtype = "gallery" | "report" | "launch";
export type ExploreTimeRange = "7d" | "30d" | "1y" | "all";
export type ExploreSort = "newest" | "oldest" | "relevant";

export const EXPLORE_TOPICS = [
  "ISRO",
  "NASA",
  "Launches",
  "Asteroids",
  "Sun",
  "Exoplanets",
  "Earth from orbit",
  "Moon & Mars",
] as const;

export type ExploreTopic = (typeof EXPLORE_TOPICS)[number];

export interface ExploreItem {
  id: string;
  type: ExploreItemType;
  subtype?: ExploreSubtype;
  title: string;
  source: string;
  url: string;
  date: string; // ISO
  description: string;
  tags: string[];
  thumbnail?: string; // https image on images-assets.nasa.gov or i.ytimg.com
  videoId?: string; // YouTube id, played through youtube-nocookie.com
  credit?: string;
  image?: string; // news: the article's own https image, shown unoptimised
  place?: string; // launches: pad and location
  status?: string; // launches: Launch Library status, e.g. "Go for Launch"
}

export interface FetchExploreParams {
  query?: string;
  types: ExploreItemType[];
  range: ExploreTimeRange;
  topics: string[];
  sort: ExploreSort;
  cursor?: number;
  limit?: number;
}

export interface FetchExploreResult {
  items: ExploreItem[];
  total: number;
  nextCursor: number | null;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const ANCHOR_MS = Date.now();

function hoursAgo(hours: number): string {
  return new Date(ANCHOR_MS - hours * HOUR).toISOString();
}

function daysAgo(days: number): string {
  return new Date(ANCHOR_MS - days * DAY).toISOString();
}

const SOURCE_META = {
  article: [
    { source: "Spaceflight News", url: "https://spaceflightnewsapi.net" },
    { source: "NASA News", url: "https://www.nasa.gov/news/" },
  ],
  video: [
    { source: "NASA YouTube", url: "https://www.youtube.com/@NASA" },
    { source: "ISRO", url: "https://www.isro.gov.in" },
  ],
  other: [
    { source: "NASA Image Library", url: "https://images.nasa.gov" },
    { source: "ISRO", url: "https://www.isro.gov.in" },
  ],
} as const;

const SEED_ENTRIES: Array<{
  type: ExploreItemType;
  subtype?: ExploreSubtype;
  title: string;
  description: string;
  tags: ExploreTopic[];
  ageLabel?: number;
  hours?: number;
}> = [
  {
    type: "article",
    title: "ISRO completes hot test of cryogenic stage for next LVM3 mission",
    description:
      "Engineers at Mahendragiri verified thrust stability across a full-duration burn ahead of vehicle integration at Sriharikota.",
    tags: ["ISRO", "Launches"],
    hours: 4,
  },
  {
    type: "video",
    title: "Solar flare watch: active region releases an X-class eruption",
    description:
      "Extreme ultraviolet imagery from the solar observatory captures the coronal mass ejection expanding across the western limb.",
    tags: ["NASA", "Sun"],
    hours: 11,
  },
  {
    type: "other",
    subtype: "gallery",
    title: "Water vapor signatures in the terminator spectrum of a temperate sub-Neptune",
    description:
      "Transmission spectroscopy constraints from three consecutive transits narrow atmospheric metallicity and cloud deck pressure.",
    tags: ["Exoplanets", "NASA"],
    hours: 18,
  },
  {
    type: "other",
    subtype: "gallery",
    title: "Nightglow arcs over the Bay of Bengal from low Earth orbit",
    description:
      "Long-exposure frame taken aboard the orbital station shows amber airglow curving above coastal city lights.",
    tags: ["Earth from orbit", "NASA"],
  },
  {
    type: "article",
    title: "Near-Earth asteroid 2026 QX4 makes a safe flyby inside lunar distance",
    description:
      "Radar observations refined the object's orbital path and rotation period with no impact risk for the coming century.",
    tags: ["Asteroids", "NASA"],
  },
  {
    type: "video",
    title: "Aditya-L1 tracks coronal holes driving high-speed solar wind streams",
    description:
      "A mission briefing walking through particle flux measurements from the Sun-Earth L1 halo orbit.",
    tags: ["ISRO", "Sun"],
  },
  {
    type: "other",
    subtype: "report",
    title: "Quarterly orbital debris conjunction summary and avoidance maneuvers",
    description:
      "Operational log of high-interest close approaches in sun-synchronous orbits and station-keeping burns executed.",
    tags: ["Earth from orbit", "Launches"],
  },
  {
    type: "other",
    subtype: "report",
    title: "Thermal inertia mapping of permanently shadowed craters near the lunar south pole",
    description:
      "Combining microwave radiometry and laser altimetry reveals patchy surface roughness across cold-trap interiors.",
    tags: ["Moon & Mars", "ISRO"],
  },
  {
    type: "article",
    title: "Upper stage completes second restart demonstration in orbital flight",
    description:
      "The auxiliary propulsion unit successfully re-ignited after a long coast phase before deploying rideshare payloads.",
    tags: ["Launches"],
  },
  {
    type: "video",
    title: "Mars rover drill core reveals layered clay minerals in ancient lakebed",
    description:
      "Mission scientists walk through spectrometer readings consistent with calm freshwater conditions.",
    tags: ["Moon & Mars", "NASA"],
  },
  {
    type: "article",
    title: "Updated spin-state catalog for 140 small main-belt asteroids",
    description:
      "Sparse light-curve inversion yields axial tilts and sidereal periods across multiple collisional families.",
    tags: ["Asteroids"],
  },
  {
    type: "other",
    subtype: "gallery",
    title: "Crescent Earth rising above the cratered lunar horizon",
    description:
      "High-contrast archival frame paired with modern colour calibration from lunar orbiter imagery.",
    tags: ["Moon & Mars", "Earth from orbit"],
  },
  {
    type: "article",
    title: "New radial-velocity survey flags two rocky exoplanets around an M dwarf",
    description:
      "High-precision echelle spectra isolate periodic stellar wobbles pointing to short-period inner worlds.",
    tags: ["Exoplanets"],
  },
  {
    type: "video",
    title: "Inside the clean room: preparing an ocean colour monitor for launch",
    description:
      "Integration engineers align the multispectral focal plane before acoustic and thermal-vacuum testing.",
    tags: ["ISRO", "Earth from orbit", "Launches"],
  },
  {
    type: "article",
    title: "Solar cycle 25 asymmetry and sunspot latitude drift models",
    description:
      "Dynamo simulations reproduce the hemispheric lag observed in magnetograms over the past four years.",
    tags: ["Sun"],
  },
  {
    type: "other",
    subtype: "report",
    title: "PSLV launch campaign timeline and orbital insertion accuracy log",
    description:
      "Post-flight summary documenting stage separation times, fairing jettison, and final sun-synchronous inclination.",
    tags: ["ISRO", "Launches"],
  },
  {
    type: "article",
    title: "Ice-rich ejecta blankets detected around fresh mid-latitude Mars craters",
    description:
      "Orbiter thermal maps confirm bright subsurface water ice exposed within days of small meteoroid impacts.",
    tags: ["Moon & Mars", "Asteroids", "NASA"],
  },
  {
    type: "video",
    title: "How gravity-assist flybys reshape deep-space asteroid trajectories",
    description:
      "Animated orbital mechanics walkthrough comparing fuel budgets with and without planetary swing-bys.",
    tags: ["Asteroids", "Launches"],
  },
  {
    type: "other",
    subtype: "report",
    title: "Aerosol optical depth retrieval over coastal megacities from orbit",
    description:
      "Cloud masking improves hourly air-quality estimates across humid tropical regions.",
    tags: ["Earth from orbit", "ISRO"],
  },
  {
    type: "other",
    subtype: "gallery",
    title: "Filament eruption captured in hydrogen-alpha solar imagery",
    description:
      "Suspended plasma loops stretch several Earth diameters above the chromosphere before lifting off.",
    tags: ["Sun", "NASA"],
  },
];

// Generate 60 items spread across the last 2 years.
export const EXPLORE_ITEMS: ExploreItem[] = Array.from({ length: 60 }, (_, idx) => {
  const seed = SEED_ENTRIES[idx % SEED_ENTRIES.length];
  const cycle = Math.floor(idx / SEED_ENTRIES.length);
  const sources = SOURCE_META[seed.type];
  const picked = sources[idx % sources.length];

  const date =
    idx < 3 && seed.hours !== undefined
      ? hoursAgo(seed.hours)
      : daysAgo(Math.round(2 + (idx - 2) * 12.4));

  const title =
    cycle === 0
      ? seed.title
      : cycle === 1
        ? `${seed.title} — follow-up analysis`
        : `${seed.title} — archival note`;

  return {
    id: `explore-${String(idx + 1).padStart(2, "0")}`,
    type: seed.type,
    subtype: seed.subtype,
    title,
    source: picked.source,
    url: picked.url,
    date,
    description: seed.description,
    tags: [...seed.tags],
  };
});

function rangeToMs(range: ExploreTimeRange): number | null {
  if (range === "7d") return 7 * DAY;
  if (range === "30d") return 30 * DAY;
  if (range === "1y") return 365 * DAY;
  return null;
}

let poolPromise: Promise<ExploreItem[]> | null = null;
export let exploreIsLive = false;

export async function loadPool(): Promise<ExploreItem[]> {
  if (!poolPromise) {
    poolPromise = fetch("/api/explore")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { items?: ExploreItem[] }) => {
        if (!d.items || d.items.length === 0) throw new Error("empty feed");
        exploreIsLive = true;
        return d.items;
      })
      .catch(() => {
        poolPromise = null; // retry next time
        exploreIsLive = false;
        return EXPLORE_ITEMS;
      });
  }
  return poolPromise;
}

export async function fetchExplore({
  query = "",
  types,
  range,
  topics,
  sort,
  cursor = 0,
  limit = 12,
}: FetchExploreParams): Promise<FetchExploreResult> {
  const pool = await loadPool();

  const q = query.trim().toLowerCase();
  const maxAgeMs = rangeToMs(range);
  const now = Date.now();

  let filtered = pool.filter((item) => {
    if (!types.includes(item.type)) return false;

    if (maxAgeMs !== null) {
      const age = now - new Date(item.date).getTime();
      if (age > maxAgeMs) return false;
    }

    if (topics.length > 0 && !item.tags.some((tag) => topics.includes(tag))) {
      return false;
    }

    if (q) {
      const hay = `${item.title} ${item.description} ${item.source} ${item.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  if (sort === "newest" || (sort === "relevant" && !q)) {
    filtered = [...filtered].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  } else if (sort === "oldest") {
    filtered = [...filtered].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
  } else if (sort === "relevant" && q) {
    const score = (item: ExploreItem): number => {
      if (item.title.toLowerCase().includes(q)) return 3;
      if (item.tags.some((t) => t.toLowerCase().includes(q))) return 2;
      return 1;
    };
    filtered = [...filtered].sort((a, b) => {
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }

  const total = filtered.length;
  const items = filtered.slice(cursor, cursor + limit);
  const nextCursor = cursor + items.length < total ? cursor + items.length : null;

  return { items, total, nextCursor };
}
