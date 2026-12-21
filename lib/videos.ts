// lib/videos.ts — server-only: finds a few videos that fit an Ask question.
//
// Sources, in order:
// 1. YouTube Data API search, only when YOUTUBE_API_KEY is set.
// 2. Without a key: the NASA Image and Video Library search (keyless) plus
//    recent uploads from the space agencies' YouTube channel feeds (keyless),
//    ranked by how many of the question's key words they mention.
import { cached } from "@/lib/sources/cache";
import { YT_CHANNELS, youtube } from "@/lib/explore/pool";

export type Video = {
  id: string;
  title: string;
  channel: string;
  /** "youtube": play videoId through youtube-nocookie.com. "file": play src in a <video>. */
  kind: "youtube" | "file";
  videoId?: string;
  src?: string;
  thumbnail?: string;
  url: string; // the video's own page, opened in a new tab
  date?: string;
};

export type VideoPicks = { videos: Video[]; source: "youtube" | "library" | "none" };

const TIMEOUT_MS = 6000;
const TTL_MS = 6 * 60 * 60 * 1000; // 6 h per query
const MAX = 4;

const STOP = new Set(
  "a an the of to in on at by for from with about into over under and or but is are was were be been being do does did can could would should will shall may might must what which who whom whose when where why how this that these those it its it's i me my we our you your they them their there here than then so if not no yes very just much many more most some any all each every tell explain show give me please space kotai happen happens happening work works make made like detailed analysis overview simply simple right now today week next currently actually really know need want thing things".split(
    " "
  )
);

/** The question's key words, in order: "Why is Mars red?" → ["mars", "red"]. */
export function keyWords(question: string): string[] {
  const words = question
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  return [...new Set(words)].slice(0, 5);
}

function https(href: unknown): string | undefined {
  if (typeof href !== "string" || !href) return undefined;
  try {
    const u = new URL(href.replace(/^http:\/\//, "https://"));
    return u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { next: { revalidate: 21600 }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// ---------- 1. YouTube Data API (needs YOUTUBE_API_KEY) ----------

type YtSearch = {
  items?: { id?: { videoId?: string }; snippet?: { title?: string; channelTitle?: string; publishedAt?: string } }[];
};

async function youtubeSearch(query: string, key: string): Promise<Video[]> {
  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    maxResults: String(MAX),
    safeSearch: "strict",
    videoEmbeddable: "true",
    relevanceLanguage: "en",
    q: `${query} space science`,
    key,
  });
  const data = (await getJson(`https://www.googleapis.com/youtube/v3/search?${params}`)) as YtSearch;
  return (data.items ?? []).flatMap((it): Video[] => {
    const vid = it.id?.videoId ?? "";
    if (!/^[A-Za-z0-9_-]{11}$/.test(vid)) return [];
    return [{
      id: `yt-${vid}`,
      title: decode(it.snippet?.title ?? "Video"),
      channel: decode(it.snippet?.channelTitle ?? "YouTube"),
      kind: "youtube",
      videoId: vid,
      thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${vid}`,
      date: it.snippet?.publishedAt,
    }];
  });
}

function decode(s: string): string {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

// ---------- 2a. NASA Image and Video Library (keyless) ----------

type NasaSearch = {
  collection?: {
    items?: {
      data?: { nasa_id?: string; title?: string; date_created?: string; center?: string }[];
      links?: { href?: string; render?: string }[];
    }[];
  };
};
type NasaAsset = { collection?: { items?: { href?: string }[] } };

/** The smallest playable MP4 NASA lists for a video. */
async function nasaMp4(nasaId: string): Promise<string | undefined> {
  const data = (await getJson(`https://images-api.nasa.gov/asset/${encodeURIComponent(nasaId)}`)) as NasaAsset;
  const hrefs = (data.collection?.items ?? []).map((i) => i.href ?? "").filter((h) => /\.mp4$/i.test(h));
  const pick =
    hrefs.find((h) => /~mobile\.mp4$/i.test(h)) ??
    hrefs.find((h) => /~small\.mp4$/i.test(h)) ??
    hrefs.find((h) => /~medium\.mp4$/i.test(h)) ??
    hrefs.find((h) => /~orig\.mp4$/i.test(h)) ??
    hrefs[0];
  return https(pick);
}

async function nasaLibrary(words: string[]): Promise<Video[]> {
  // Try the two strongest words together, then the strongest alone.
  const queries = [words.slice(0, 2).join(" "), words[0]].filter((q, i, a) => q && a.indexOf(q) === i);
  for (const q of queries) {
    const data = (await getJson(
      `https://images-api.nasa.gov/search?media_type=video&q=${encodeURIComponent(q)}`
    )) as NasaSearch;
    const items = (data.collection?.items ?? []).slice(0, 6);
    const found = await Promise.all(
      items.map(async (it): Promise<Video | null> => {
        const d = it.data?.[0];
        const id = d?.nasa_id;
        if (!id || !d?.title) return null;
        const src = await nasaMp4(id).catch(() => undefined);
        if (!src) return null;
        return {
          id: `nasa-${id}`,
          title: d.title,
          channel: d.center ? `NASA ${d.center}` : "NASA",
          kind: "file",
          src,
          thumbnail: https(it.links?.find((l) => l.render === "image")?.href ?? it.links?.[0]?.href),
          url: `https://images.nasa.gov/details/${encodeURIComponent(id)}`,
          date: d.date_created,
        };
      })
    );
    const ok = found.filter((v): v is Video => v !== null);
    if (ok.length) return ok;
  }
  return [];
}

// ---------- 2b. Space agencies' YouTube channel feeds (keyless) ----------

async function channelMatches(words: string[]): Promise<Video[]> {
  const settled = await Promise.allSettled(YT_CHANNELS.map(([n, id]) => youtube(n, id)));
  const all = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return all
    .map((it) => {
      const text = `${it.title} ${it.description}`.toLowerCase();
      const score = words.reduce((n, w) => n + (text.includes(w) ? 1 : 0), 0);
      return { it, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || new Date(b.it.date).getTime() - new Date(a.it.date).getTime())
    .slice(0, MAX)
    .map(({ it }): Video => ({
      id: it.id,
      title: it.title,
      channel: it.credit?.replace(/ on YouTube$/, "") ?? it.source,
      kind: "youtube",
      videoId: it.videoId,
      thumbnail: it.thumbnail,
      url: it.url,
      date: it.date,
    }));
}

// ---------- entry point ----------

export function findVideos(question: string): Promise<VideoPicks> {
  const words = keyWords(question);
  if (!words.length) return Promise.resolve({ videos: [], source: "none" });
  const key = process.env.YOUTUBE_API_KEY?.trim();

  return cached(`videos:${key ? "yt" : "lib"}:${words.join(" ")}`, TTL_MS, async (): Promise<VideoPicks> => {
    if (key) {
      const yt = await youtubeSearch(words.join(" "), key).catch(() => [] as Video[]);
      if (yt.length) return { videos: yt, source: "youtube" };
    }
    const [lib, feeds] = await Promise.all([
      nasaLibrary(words).catch(() => [] as Video[]),
      channelMatches(words).catch(() => [] as Video[]),
    ]);
    // Agency channel uploads first (newer, more watchable), NASA library to fill.
    const seen = new Set<string>();
    const videos = [...feeds.slice(0, 2), ...lib, ...feeds.slice(2)]
      .filter((v) => (seen.has(v.id) ? false : (seen.add(v.id), true)))
      .slice(0, MAX);
    return { videos, source: videos.length ? "library" : "none" };
  });
}
