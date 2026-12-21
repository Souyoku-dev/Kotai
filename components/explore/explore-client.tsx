"use client";

// Explore: a sticky search and filter bar, the latest top story, upcoming
// launches, and a mixed masonry grid of news, NASA images and videos. The
// Videos filter switches to a player with a grid of thumbnails.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { exploreIsLive, loadPool, type ExploreItem } from "@/lib/mock/explore";
import { MediaLightbox } from "./explore-media";
import {
  CardSkeleton,
  FeaturedCard,
  FeaturedSkeleton,
  FOCUS,
  ImageTile,
  LaunchCard,
  NewsCard,
  Reveal,
  VideoCard,
  estimateHeight,
} from "./explore-cards";
import { VideoSection } from "./video-section";

type Filter = "all" | "news" | "images" | "videos" | "launches";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "news", label: "News" },
  { value: "images", label: "Images" },
  { value: "videos", label: "Videos" },
  { value: "launches", label: "Launches" },
];

const PAGE = 12;
const LAUNCH_GRACE_MS = 6 * 60 * 60 * 1000; // keep a launch for 6 h after its time

const isNews = (i: ExploreItem) => i.type === "article" || i.subtype === "report";
const isImage = (i: ExploreItem) => i.subtype === "gallery" && Boolean(i.thumbnail);
const isVideo = (i: ExploreItem) => i.type === "video" && Boolean(i.videoId);
const isLaunch = (i: ExploreItem) => i.subtype === "launch";

function matches(item: ExploreItem, q: string): boolean {
  if (!q) return true;
  return `${item.title} ${item.description} ${item.source} ${item.credit ?? ""} ${item.place ?? ""} ${item.tags.join(" ")}`
    .toLowerCase()
    .includes(q);
}

// ---------- column count for the masonry ----------

const COLUMN_QUERIES = ["(max-width: 47.99rem)", "(max-width: 63.99rem)"] as const;

function subscribeColumns(callback: () => void) {
  const lists = COLUMN_QUERIES.map((q) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", callback));
  return () => lists.forEach((l) => l.removeEventListener("change", callback));
}

function getColumns(): number {
  if (window.matchMedia(COLUMN_QUERIES[0]).matches) return 1;
  if (window.matchMedia(COLUMN_QUERIES[1]).matches) return 2;
  return 3;
}

/** Places each item in the shortest column, so earlier items never move. */
function toColumns(items: ExploreItem[], count: number): ExploreItem[][] {
  const cols: ExploreItem[][] = Array.from({ length: count }, () => []);
  const heights = new Array(count).fill(0);
  for (const item of items) {
    let target = 0;
    for (let c = 1; c < count; c++) if (heights[c] < heights[target] - 0.05) target = c;
    cols[target].push(item);
    heights[target] += estimateHeight(item) + 0.15;
  }
  return cols;
}

// ---------- component ----------

export function ExploreClient() {
  const [pool, setPool] = useState<ExploreItem[] | null>(null);
  const [live, setLive] = useState(true);
  const [now, setNow] = useState(0);
  const [attempt, setAttempt] = useState(0);

  const [filter, setFilter] = useState<Filter>("all");
  const [rawQuery, setRawQuery] = useState("");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE);
  const [lightbox, setLightbox] = useState<ExploreItem | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [autoplay, setAutoplay] = useState(false);

  const columns = useSyncExternalStore(subscribeColumns, getColumns, () => 3);
  const reduced = useReducedMotion();
  const topRef = useRef<HTMLDivElement>(null);

  // Load the feed once (and again on Retry).
  useEffect(() => {
    let cancelled = false;
    loadPool().then((items) => {
      if (cancelled) return;
      setPool(items);
      setLive(exploreIsLive);
      setNow(Date.now());
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  // Debounce the search box.
  useEffect(() => {
    const t = window.setTimeout(() => setQuery(rawQuery.trim().toLowerCase()), 250);
    return () => window.clearTimeout(t);
  }, [rawQuery]);

  const groups = useMemo(() => {
    const items = (pool ?? []).filter((i) => matches(i, query));
    const launches = items
      .filter((i) => isLaunch(i) && (!now || new Date(i.date).getTime() > now - LAUNCH_GRACE_MS))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const rest = items
      .filter((i) => !isLaunch(i))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const news = rest.filter(isNews);
    return {
      launches,
      news,
      images: rest.filter(isImage),
      videos: rest.filter(isVideo),
      mixed: rest.filter((i) => isNews(i) || isImage(i) || isVideo(i)),
      featured: news.find((n) => n.image) ?? news[0] ?? null,
    };
  }, [pool, query, now]);

  // The list shown in the grid for the current filter.
  const list = useMemo(() => {
    switch (filter) {
      case "news":
        return groups.news;
      case "images":
        return groups.images;
      case "videos":
        return groups.videos;
      case "launches":
        return groups.launches;
      default:
        return groups.mixed.filter((i) => i.id !== groups.featured?.id);
    }
  }, [filter, groups]);

  const shown = list.slice(0, visible);
  const masonry = useMemo(() => toColumns(shown, columns), [shown, columns]);
  const loading = pool === null;
  const showFeatured = filter === "all" && !query && groups.featured;

  const scrollToTop = useCallback(() => {
    const top = (topRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 100;
    if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
  }, [reduced]);

  const choose = (value: Filter) => {
    setFilter(value);
    setVisible(PAGE);
    scrollToTop();
  };

  const playVideo = useCallback(
    (item: ExploreItem) => {
      setVideoId(item.id);
      setAutoplay(true);
      setFilter("videos");
    },
    [],
  );

  const openImage = useCallback((item: ExploreItem) => setLightbox(item), []);
  const closeLightbox = useCallback(() => setLightbox(null), []);

  const clearSearch = () => {
    setRawQuery("");
    setQuery("");
  };

  const count = filter === "all" ? list.length + (showFeatured ? 1 : 0) : list.length;
  const announce = loading
    ? "Loading the Explore feed."
    : `${count} ${count === 1 ? "result" : "results"}${query ? ` for ${query}` : ""}.`;

  const renderCard = (item: ExploreItem) => {
    if (isImage(item)) return <ImageTile item={item} onOpen={openImage} />;
    if (isVideo(item)) return <VideoCard item={item} now={now} onPlay={playVideo} />;
    if (isLaunch(item)) return <LaunchCard item={item} now={now} />;
    return <NewsCard item={item} now={now} />;
  };

  return (
    <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-6 pt-32 pb-24 max-md:px-5 max-md:pt-28 max-md:pb-16">
      <header className="max-w-[720px]">
        <p className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase">
          Explore
        </p>
        <h1 className="mt-3 text-[clamp(32px,4vw,56px)] leading-tight font-normal tracking-[0.08em] text-[var(--starlight)] uppercase">
          Space, right now
        </h1>
        <p className="mt-4 font-sans text-[17px] leading-relaxed text-[color-mix(in_srgb,var(--starlight)_80%,transparent)]">
          The latest spaceflight news, NASA images, videos from space agencies
          and upcoming launches, newest first.
        </p>
      </header>

      {/* Sticky search + filters, just under the navbar */}
      <div
        ref={topRef}
        className="sticky top-[88px] z-30 mt-10 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-strong)] p-3 backdrop-blur-[18px] max-md:top-[84px] max-md:mt-8 max-md:p-2.5"
      >
        <div className="flex items-center gap-3 max-md:flex-col max-md:items-stretch max-md:gap-2.5">
          <div className="relative flex-1">
            <label htmlFor="explore-search" className="sr-only">
              Search Explore
            </label>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[18px] text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]"
            >
              ⌕
            </span>
            <input
              id="explore-search"
              type="search"
              value={rawQuery}
              onChange={(e) => {
                setRawQuery(e.target.value);
                setVisible(PAGE);
              }}
              placeholder="Search Mars, Artemis, ISRO, Starship…"
              autoComplete="off"
              className="h-12 w-full rounded-xl border border-[var(--glass-border)] bg-[color-mix(in_srgb,var(--ink)_55%,transparent)] pr-4 pl-11 font-sans text-[17px] text-[var(--starlight)] placeholder:text-[color-mix(in_srgb,var(--starlight)_55%,transparent)] focus-visible:border-[var(--twilight-lilac)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)] max-md:h-11 max-md:text-[16px]"
            />
          </div>
          <div
            role="group"
            aria-label="Filter by type"
            className="flex gap-2 overflow-x-auto max-md:-mx-0.5 max-md:px-0.5 max-md:pb-0.5"
          >
            {FILTERS.map((f) => {
              const active = filter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => choose(f.value)}
                  className={`h-10 shrink-0 rounded-full border px-4 font-sans text-[15px] transition-colors duration-150 motion-reduce:transition-none ${FOCUS} focus-visible:outline-offset-2 ${
                    active
                      ? "border-[var(--twilight-lilac)] bg-[color-mix(in_srgb,var(--twilight-lilac)_22%,transparent)] text-[var(--starlight)]"
                      : "border-[var(--glass-border)] text-[color-mix(in_srgb,var(--starlight)_82%,transparent)] hover:border-[var(--glass-border-hover)] hover:text-[var(--starlight)]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {!loading && !live ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[color-mix(in_srgb,var(--warning)_45%,transparent)] bg-[color-mix(in_srgb,var(--warning)_10%,transparent)] px-4 py-3">
          <p className="font-sans text-[15px] text-[var(--starlight)]">
            The live feed couldn&apos;t load, so these are sample stories.
          </p>
          <button
            type="button"
            onClick={() => setAttempt((a) => a + 1)}
            className={`rounded-full border border-[var(--glass-border-hover)] px-4 py-1.5 font-sans max-md:min-h-11 text-[14px] text-[var(--starlight)] hover:bg-[color-mix(in_srgb,var(--twilight-lilac)_18%,transparent)] ${FOCUS}`}
          >
            Try again
          </button>
        </div>
      ) : null}

      <div className="mt-8">
        {loading ? (
          <div className="flex flex-col gap-8" aria-hidden="true">
            <FeaturedSkeleton />
            <div className="grid grid-cols-3 gap-5 max-lg:grid-cols-2 max-md:grid-cols-1">
              {Array.from({ length: 6 }, (_, i) => (
                <CardSkeleton key={i} tall={i % 3 === 1} />
              ))}
            </div>
          </div>
        ) : filter === "videos" ? (
          groups.videos.length > 0 ? (
            <VideoSection
              videos={groups.videos}
              now={now}
              selectedId={videoId}
              autoplay={autoplay}
              onSelect={(item) => {
                setVideoId(item.id);
                setAutoplay(true);
              }}
            />
          ) : (
            <EmptyState query={query} kind="videos" onClear={clearSearch} />
          )
        ) : (
          <div className="flex flex-col gap-10">
            {showFeatured && groups.featured ? (
              <Reveal>
                <FeaturedCard item={groups.featured} now={now} />
              </Reveal>
            ) : null}

            {filter === "all" && !query && groups.launches.length > 0 ? (
              <section aria-labelledby="next-launches-heading">
                <div className="flex items-center justify-between gap-4">
                  <h2
                    id="next-launches-heading"
                    className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase"
                  >
                    Next launches
                  </h2>
                  <button
                    type="button"
                    onClick={() => choose("launches")}
                    className={`rounded-sm font-sans text-[14px] text-[var(--twilight-lilac)] underline underline-offset-4 hover:text-[var(--starlight)] ${FOCUS}`}
                  >
                    See all launches
                  </button>
                </div>
                <ul className="mt-4 grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-md:grid-cols-1">
                  {groups.launches.slice(0, 4).map((item) => (
                    <li key={item.id}>
                      <Reveal className="h-full">
                        <LaunchCard item={item} now={now} />
                      </Reveal>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {list.length === 0 ? (
              <EmptyState query={query} kind={filter} onClear={clearSearch} />
            ) : filter === "launches" ? (
              <ul className="grid grid-cols-3 gap-5 max-lg:grid-cols-2 max-md:grid-cols-1">
                {shown.map((item) => (
                  <li key={item.id}>
                    <Reveal className="h-full">
                      <LaunchCard item={item} now={now} />
                    </Reveal>
                  </li>
                ))}
              </ul>
            ) : (
              <section aria-label={filter === "all" ? "Latest from space" : FILTERS.find((f) => f.value === filter)?.label}>
                {filter === "all" ? (
                  <h2 className="mb-4 font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase">
                    Latest
                  </h2>
                ) : null}
                <div className="flex gap-5" style={{ alignItems: "flex-start" }}>
                  {masonry.map((col, c) => (
                    <ul key={c} className="flex min-w-0 flex-1 flex-col gap-5">
                      {col.map((item) => (
                        <li key={item.id}>
                          <Reveal>{renderCard(item)}</Reveal>
                        </li>
                      ))}
                    </ul>
                  ))}
                </div>
              </section>
            )}

            {visible < list.length ? (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisible((v) => v + PAGE)}
                  className={`rounded-full border border-[var(--glass-border-hover)] bg-[var(--glass-bg-strong)] px-6 py-3 font-sans text-[15px] text-[var(--starlight)] transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--twilight-lilac)_18%,transparent)] motion-reduce:transition-none ${FOCUS}`}
                >
                  Load more
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <MediaLightbox item={lightbox} onClose={closeLightbox} />
    </main>
  );
}

function EmptyState({ query, kind, onClear }: { query: string; kind: Filter; onClear: () => void }) {
  const what = kind === "all" ? "stories" : kind;
  return (
    <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-strong)] px-6 py-14 text-center backdrop-blur-[14px]">
      <p className="font-sans text-[20px] font-semibold text-[var(--starlight)]">
        {query ? `No ${what} match \u201c${query}\u201d` : `No ${what} to show right now`}
      </p>
      <p className="mx-auto mt-2 max-w-[460px] font-sans text-[16px] leading-relaxed text-[color-mix(in_srgb,var(--starlight)_78%,transparent)]">
        {query
          ? "Try a shorter word, or ask KŌTAI the question directly."
          : "The source may be busy. Try again in a few minutes, or ask KŌTAI instead."}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {query ? (
          <button
            type="button"
            onClick={onClear}
            className={`rounded-full border border-[var(--glass-border-hover)] px-5 py-2.5 font-sans text-[15px] text-[var(--starlight)] hover:bg-[color-mix(in_srgb,var(--twilight-lilac)_18%,transparent)] ${FOCUS}`}
          >
            Clear search
          </button>
        ) : null}
        <Link
          href={query ? `/ask?q=${encodeURIComponent(query)}` : "/ask"}
          className={`rounded-full bg-[var(--starlight)] px-5 py-2.5 font-sans text-[15px] font-semibold text-[var(--ink)] hover:bg-[var(--twilight-lilac)] ${FOCUS}`}
        >
          Ask KŌTAI
        </Link>
      </div>
    </div>
  );
}
