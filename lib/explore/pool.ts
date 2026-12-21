// lib/explore/pool.ts — server-only: builds the live Explore feed from keyless public sources.
import type { ExploreItem } from "@/lib/mock/explore";

const TIMEOUT_MS = 8000;
const REVALIDATE = 1800; // 30 min

const TOPIC_RULES: [string, RegExp][] = [
  ["ISRO", /\bisro\b|chandrayaan|gaganyaan|aditya|pslv|gslv|lvm3|sriharikota|india/i],
  ["NASA", /\bnasa\b|artemis|jpl|goddard|kennedy/i],
  ["Launches", /launch|rocket|falcon|starship|liftoff|booster|starlink|electron|vulcan|ariane/i],
  ["Asteroids", /asteroid|near-earth|\bneo\b|comet|meteor|planetary defen/i],
  ["Sun", /\bsun\b|solar|flare|coronal|heliophysics|aditya/i],
  ["Exoplanets", /exoplanet|habitable|webb|jwst|tess|kepler/i],
  ["Earth from orbit", /earth observation|satellite image|climate|weather satellite|landsat|from orbit|\biss\b|space station/i],
  ["Moon & Mars", /\bmoon\b|lunar|mars|martian|perseverance|curiosity|artemis/i],
];

function tagsFor(text: string): string[] {
  return TOPIC_RULES.filter(([, re]) => re.test(text)).map(([t]) => t);
}

function clip(s: unknown, n = 220): string {
  const t = String(s ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { next: { revalidate: REVALIDATE }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.json();
}

interface SnapiItem { id: number; title: string; url: string; image_url?: string; summary: string; news_site: string; published_at: string }

// A news image, kept only when it is a plain https URL.
function httpsImage(href: unknown): string | undefined {
  if (typeof href !== "string") return undefined;
  try {
    const u = new URL(href);
    return u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

async function snapi(kind: "articles" | "blogs" | "reports", limit: number): Promise<ExploreItem[]> {
  const data = (await getJson(`https://api.spaceflightnewsapi.net/v4/${kind}/?limit=${limit}&ordering=-published_at`)) as { results?: SnapiItem[] };
  return (data.results ?? []).map((r): ExploreItem => ({
    id: `snapi-${kind}-${r.id}`,
    type: kind === "reports" ? "other" : "article",
    subtype: kind === "reports" ? "report" : undefined,
    title: clip(r.title, 160),
    source: r.news_site || "Spaceflight News",
    url: r.url,
    date: r.published_at,
    description: clip(r.summary),
    image: httpsImage(r.image_url),
    tags: tagsFor(`${r.title} ${r.summary}`),
  }));
}

// YouTube channel RSS feeds (no key). Parsed with simple regexes, no packages.
// Channel ids checked on 20 Dec 2026 against public channel stats pages.
export const YT_CHANNELS: [string, string][] = [
  ["NASA", "UCLA_DiR1FfKNvjuUpBHmylQ"],
  ["ISRO", "UCw5hEVOTfz_AfzsNFWyNlNg"],
  ["ESA", "UCIBaDdAbGlFDeS33shmlD0A"],
  ["NASA JPL", "UCryGec9PdUCLjpJW2mgCuLw"],
  ["SpaceX", "UCtI0Hodo5o5dUb67FeUjDeA"],
  ["Rocket Lab", "UCsWq7LZaizhIi-c-Yo_bcpw"],
  ["ESO", "UCIhYoC2VIAJqCkoIWNHBQ3Q"],
  ["Webb", "UCfi4_aCc2nEhtUMSGqaim_Q"],
];

// Space-only filter for videos: keep an item only if its title or description
// names a space subject, and drop anything that reads as finance.
const SPACE_ALLOW =
  /\b(space|spacecraft|spacewalk|rockets?|launch(es|ed|ing)?|orbit(s|al|ing)?|planets?|planetary|moons?|lunar|mars|martian|nasa|isro|esa|satellites?|telescopes?|astronauts?|galax(y|ies)|stars?|starship|starlink|iss|comets?|asteroids?|webb|jwst|hubble|nebula|exoplanets?|universe|cosmos|cosmic|solar|eclipse|artemis|missions?|rovers?|crew|capsule|liftoff|chandrayaan|gaganyaan|aditya|pslv|gslv)\b/i;
const SPACE_BLOCK = /\b(stocks?|markets?|shares?|crypto|cryptocurrency|trading)\b/i;

export function isSpaceVideo(title: string, description: string): boolean {
  const text = `${title} ${description}`;
  return SPACE_ALLOW.test(text) && !SPACE_BLOCK.test(text);
}

function pick(block: string, re: RegExp): string {
  const m = block.match(re);
  return m ? m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">") : "";
}

export async function youtube(name: string, channelId: string): Promise<ExploreItem[]> {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
    next: { revalidate: REVALIDATE },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`YouTube ${name} → HTTP ${res.status}`);
  const xml = await res.text();
  const entries = xml.split("<entry>").slice(1);
  return entries.flatMap((e): ExploreItem[] => {
    const rawId = pick(e, /<yt:videoId>([^<]+)<\/yt:videoId>/);
    // Only a plain 11-character id is used to build thumbnail and player URLs.
    const vid = /^[A-Za-z0-9_-]{11}$/.test(rawId) ? rawId : "";
    const title = pick(e, /<title>([^<]*)<\/title>/);
    const desc = pick(e, /<media:description>([\s\S]*?)<\/media:description>/);
    const date = pick(e, /<published>([^<]+)<\/published>/);
    if (!vid || !date || !isSpaceVideo(title, desc)) return [];
    return [{
      id: `yt-${vid}`,
      type: "video" as const,
      title: clip(title, 160),
      source: `${name} YouTube`,
      url: `https://www.youtube.com/watch?v=${vid}`,
      thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      videoId: vid,
      credit: `${name} on YouTube`,
      date,
      description: clip(desc) || `A video from ${name}.`,
      tags: Array.from(new Set([...(name === "ISRO" || name.startsWith("NASA") ? [name === "ISRO" ? "ISRO" : "NASA"] : []), ...tagsFor(`${title} ${desc}`)])),
    }];
  });
}

interface NasaImg {
  data?: {
    nasa_id: string;
    title: string;
    description?: string;
    date_created: string;
    photographer?: string;
    secondary_creator?: string;
    center?: string;
  }[];
  links?: { href?: string; render?: string }[];
}

// The API's preview link, kept only when it is an https image on NASA's asset host.
function nasaThumb(href: unknown): string | undefined {
  if (typeof href !== "string") return undefined;
  try {
    const u = new URL(href);
    return u.protocol === "https:" && u.hostname === "images-assets.nasa.gov" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

async function nasaImages(): Promise<ExploreItem[]> {
  const year = new Date().getFullYear() - 1;
  const data = (await getJson(`https://images-api.nasa.gov/search?media_type=image&year_start=${year}&page_size=40`)) as {
    collection?: { items?: NasaImg[] };
  };
  return (data.collection?.items ?? []).flatMap((it) => {
    const d = it.data?.[0];
    if (!d) return [];
    const credit = [d.photographer, d.secondary_creator].find((c) => typeof c === "string" && c.trim()) ??
      (d.center ? `NASA ${d.center}` : "NASA");
    return [{
      id: `nasa-img-${d.nasa_id}`,
      type: "other" as const,
      subtype: "gallery" as const,
      title: clip(d.title, 160),
      source: "NASA Image Library",
      url: `https://images.nasa.gov/details/${encodeURIComponent(d.nasa_id)}`,
      thumbnail: nasaThumb(it.links?.[0]?.href),
      credit: clip(credit, 120),
      date: d.date_created,
      description: clip(d.description) || "An image from NASA's library.",
      tags: Array.from(new Set(["NASA", ...tagsFor(`${d.title} ${d.description ?? ""}`)])),
    }];
  });
}

// Upcoming launches from Launch Library 2. Same URL and cache time as the
// Fetcher's launches source, so the two share one cached request.
interface Ll2Launch {
  id?: string;
  name?: string | null;
  net?: string | null;
  status?: { name?: string | null } | null;
  launch_service_provider?: { name?: string | null } | null;
  pad?: { name?: string | null; location?: { name?: string | null } | null } | null;
  mission?: { description?: string | null } | null;
}

function launchesBase(): string {
  const raw = process.env.LAUNCHES_BASE?.trim();
  return (raw && raw.length > 0 ? raw : "https://ll.thespacedevs.com/2.2.0").replace(/\/+$/, "");
}

async function launches(): Promise<ExploreItem[]> {
  const data = (await getJson(`${launchesBase()}/launch/upcoming/?limit=10`)) as { results?: Ll2Launch[] };
  return (data.results ?? []).flatMap((l): ExploreItem[] => {
    const name = clip(l.name, 160);
    if (!name || !l.net || Number.isNaN(new Date(l.net).getTime())) return [];
    const provider = clip(l.launch_service_provider?.name, 80);
    const place = [l.pad?.name, l.pad?.location?.name].filter(Boolean).join(", ");
    return [{
      id: `ll2-${l.id ?? name}`,
      type: "other",
      subtype: "launch",
      title: name,
      source: "Launch Library 2",
      // Opens Ask KŌTAI with a question about this launch.
      url: `/ask?q=${encodeURIComponent(`When is the ${name} launch?`)}`,
      date: new Date(l.net).toISOString(),
      description: clip(l.mission?.description) || `${provider || "A rocket"} launch${place ? ` from ${clip(place, 100)}` : ""}.`,
      credit: provider || undefined,
      place: clip(place, 120) || undefined,
      status: clip(l.status?.name, 40) || undefined,
      tags: Array.from(new Set(["Launches", ...tagsFor(`${name} ${provider} ${place}`)])),
    }];
  });
}

export interface ExplorePool { items: ExploreItem[]; failed: string[] }

export async function buildExplorePool(): Promise<ExplorePool> {
  const jobs: [string, Promise<ExploreItem[]>][] = [
    ["articles", snapi("articles", 100)],
    ["blogs", snapi("blogs", 40)],
    ["reports", snapi("reports", 30)],
    ...YT_CHANNELS.map(([n, id]) => [`youtube-${n}`, youtube(n, id)] as [string, Promise<ExploreItem[]>]),
    ["nasa-images", nasaImages()],
    ["launches", launches()],
  ];
  const settled = await Promise.allSettled(jobs.map(([, p]) => p));
  const failed: string[] = [];
  const seen = new Set<string>();
  const items: ExploreItem[] = [];
  settled.forEach((r, i) => {
    if (r.status === "rejected") { failed.push(jobs[i][0]); return; }
    for (const it of r.value) {
      if (!it.url || seen.has(it.url) || Number.isNaN(new Date(it.date).getTime())) continue;
      seen.add(it.url);
      items.push(it);
    }
  });
  items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return { items, failed };
}
