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

interface SnapiItem { id: number; title: string; url: string; summary: string; news_site: string; published_at: string }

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
    tags: tagsFor(`${r.title} ${r.summary}`),
  }));
}

// YouTube channel RSS feeds (no key). Parsed with simple regexes, no packages.
const YT_CHANNELS: [string, string][] = [
  ["NASA", "UCLA_DiR1FfKNvjuUpBHmylQ"],
  ["ISRO", "UCw5TLrz3qADabwezTEcOmgQ"],
  ["ESA", "UCIBaDdAbGlFDeS33shmlD0A"],
];

function pick(block: string, re: RegExp): string {
  const m = block.match(re);
  return m ? m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">") : "";
}

async function youtube(name: string, channelId: string): Promise<ExploreItem[]> {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
    next: { revalidate: REVALIDATE },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`YouTube ${name} → HTTP ${res.status}`);
  const xml = await res.text();
  const entries = xml.split("<entry>").slice(1);
  return entries.map((e) => {
    const rawId = pick(e, /<yt:videoId>([^<]+)<\/yt:videoId>/);
    // Only a plain 11-character id is used to build thumbnail and player URLs.
    const vid = /^[A-Za-z0-9_-]{11}$/.test(rawId) ? rawId : "";
    const title = pick(e, /<title>([^<]*)<\/title>/);
    const desc = pick(e, /<media:description>([\s\S]*?)<\/media:description>/);
    return {
      id: `yt-${vid}`,
      type: "video" as const,
      title: clip(title, 160),
      source: `${name} YouTube`,
      url: `https://www.youtube.com/watch?v=${vid}`,
      thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      videoId: vid,
      credit: `${name} on YouTube`,
      date: pick(e, /<published>([^<]+)<\/published>/),
      description: clip(desc) || `A video from ${name}.`,
      tags: Array.from(new Set([...(name === "ISRO" || name === "NASA" ? [name] : []), ...tagsFor(`${title} ${desc}`)])),
    };
  }).filter((i) => i.id !== "yt-" && i.date);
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

export interface ExplorePool { items: ExploreItem[]; failed: string[] }

export async function buildExplorePool(): Promise<ExplorePool> {
  const jobs: [string, Promise<ExploreItem[]>][] = [
    ["articles", snapi("articles", 100)],
    ["blogs", snapi("blogs", 40)],
    ["reports", snapi("reports", 30)],
    ...YT_CHANNELS.map(([n, id]) => [`youtube-${n}`, youtube(n, id)] as [string, Promise<ExploreItem[]>]),
    ["nasa-images", nasaImages()],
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
