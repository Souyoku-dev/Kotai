"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  EXPLORE_TOPICS,
  fetchExplore,
  type ExploreItem,
  type ExploreItemType,
  type ExploreSort,
  type ExploreTimeRange,
} from "@/lib/mock/explore";
import { SideArt } from "@/components/site/side-art";
import { MediaGrid, MediaLightbox, groupFeed } from "@/components/explore/explore-media";

const TYPE_OPTIONS: Array<{ value: ExploreItemType; label: string }> = [
  { value: "article", label: "Articles" },
  { value: "video", label: "Videos" },
  { value: "other", label: "Other" },
];

const TIME_OPTIONS: Array<{ value: ExploreTimeRange; label: string }> = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "1y", label: "1 year" },
  { value: "all", label: "All time" },
];

const DEFAULT_TYPES: ExploreItemType[] = ["article", "video", "other"];
const DAY_MS = 24 * 60 * 60 * 1000;

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
    .format(new Date(iso))
    .toUpperCase();
}

function getTypeLabel(item: ExploreItem): string {
  if (item.type === "other" && item.subtype) {
    return item.subtype.toUpperCase();
  }
  return item.type.toUpperCase();
}

function isNewItem(iso: string): boolean {
  return Date.now() - new Date(iso).getTime() < DAY_MS;
}

export function ExploreClient() {
  const shouldReduceMotion = useReducedMotion();

  const [rawQuery, setRawQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [types, setTypes] = useState<ExploreItemType[]>(DEFAULT_TYPES);
  const [range, setRange] = useState<ExploreTimeRange>("all");
  const [topics, setTopics] = useState<string[]>([]);
  const [sort, setSort] = useState<ExploreSort>("newest");

  const [items, setItems] = useState<ExploreItem[]>([]);
  const [total, setTotal] = useState(0);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");

  const [sheetOpen, setSheetOpen] = useState(false);
  const [mediaItem, setMediaItem] = useState<ExploreItem | null>(null);
  const closeMedia = useCallback(() => setMediaItem(null), []);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const requestIdRef = useRef(0);

  // Scroll darkness backdrop (capped at 0.55 opacity, placed below space-sky -z-10)
  const { scrollYProgress } = useScroll();
  const smoothOpacity = useTransform(
    scrollYProgress,
    [0, 0.15, 0.45, 0.8, 1],
    [0.12, 0.28, 0.42, 0.55, 0.55],
  );
  const [stepOpacity, setStepOpacity] = useState(0.12);

  useEffect(() => {
    if (!shouldReduceMotion) return;
    return scrollYProgress.on("change", (latest) => {
      if (latest < 0.15) {
        setStepOpacity(0.12);
      } else if (latest < 0.45) {
        setStepOpacity(0.28);
      } else if (latest < 0.8) {
        setStepOpacity(0.42);
      } else {
        setStepOpacity(0.55);
      }
    });
  }, [scrollYProgress, shouldReduceMotion]);

  // Debounce search query 300ms
  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQuery(rawQuery.trim());
    }, 300);
    return () => window.clearTimeout(id);
  }, [rawQuery]);

  // Derive effective sort so clearing the query falls back to "newest"
  const effectiveSort: ExploreSort =
    !debouncedQuery && sort === "relevant" ? "newest" : sort;

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (types.length !== DEFAULT_TYPES.length) {
      count += DEFAULT_TYPES.length - types.length;
    }
    if (range !== "all") count += 1;
    count += topics.length;
    return count;
  }, [types, range, topics]);

  const isDefaultState = activeFilterCount === 0 && !debouncedQuery && effectiveSort === "newest";

  const loadPage = useCallback(
    async (cursor: number, append: boolean) => {
      const reqId = ++requestIdRef.current;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(false);

      try {
        const res = await fetchExplore({
          query: debouncedQuery,
          types,
          range,
          topics,
          sort: effectiveSort,
          cursor,
          limit: 12,
        });
        if (reqId !== requestIdRef.current) return;

        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setTotal(res.total);
        setNextCursor(res.nextCursor);
        if (append && res.items.length > 0) {
          setLiveMessage(`${res.items.length} more items loaded`);
        }
      } catch {
        if (reqId !== requestIdRef.current) return;
        setError(true);
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [debouncedQuery, types, range, topics, effectiveSort],
  );

  useEffect(() => {
    let cancelled = false;
    const reqId = ++requestIdRef.current;
    fetchExplore({
      query: debouncedQuery,
      types,
      range,
      topics,
      sort: effectiveSort,
      cursor: 0,
      limit: 12,
    })
      .then((res) => {
        if (cancelled || reqId !== requestIdRef.current) return;
        setItems(res.items);
        setTotal(res.total);
        setNextCursor(res.nextCursor);
        setError(false);
        setLoading(false);
        setLoadingMore(false);
      })
      .catch(() => {
        if (cancelled || reqId !== requestIdRef.current) return;
        setError(true);
        setLoading(false);
        setLoadingMore(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, types, range, topics, effectiveSort]);

  // Infinite scroll sentinel 400px before end
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || nextCursor === null || loading || loadingMore || error) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadPage(nextCursor, true);
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [nextCursor, loading, loadingMore, error, loadPage]);

  // Escape & focus trap for mobile bottom sheet
  useEffect(() => {
    if (!sheetOpen) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    sheetRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSheetOpen(false);
        return;
      }
      if (e.key === "Tab" && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      prevFocused?.focus();
    };
  }, [sheetOpen]);

  const toggleType = (value: ExploreItemType) => {
    setTypes((prev) => {
      if (prev.includes(value)) {
        if (prev.length === 1) return prev; // Never allow zero types
        return prev.filter((t) => t !== value);
      }
      return [...prev, value];
    });
  };

  const toggleTopic = (topic: string) => {
    setTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
    );
  };

  const clearFilters = () => {
    setTypes(DEFAULT_TYPES);
    setRange("all");
    setTopics([]);
    setRawQuery("");
    setDebouncedQuery("");
    setSort("newest");
  };

  const renderFilterSections = (layout: "rail" | "sheet") => (
    <div className={layout === "rail" ? "space-y-7" : "space-y-6"}>
      <div>
        <p className="mb-3 font-mono text-[12px] tracking-[0.08em] uppercase text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]">
          TYPE
        </p>
        <div className="flex flex-wrap gap-2">
          {TYPE_OPTIONS.map((opt) => {
            const active = types.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => toggleType(opt.value)}
                className={`inline-flex h-9 items-center rounded-full border px-4 font-mono text-[13px] tracking-[0.04em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none ${
                  active
                    ? "border-[var(--twilight-lilac)] bg-[color-mix(in_srgb,var(--twilight-lilac)_15%,transparent)] text-[var(--starlight)]"
                    : "border-[color-mix(in_srgb,var(--starlight)_20%,transparent)] text-[color-mix(in_srgb,var(--starlight)_75%,transparent)] hover:border-[color-mix(in_srgb,var(--starlight)_40%,transparent)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-3 font-mono text-[12px] tracking-[0.08em] uppercase text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]">
          TIME
        </p>
        <div
          role="radiogroup"
          aria-label="Time range"
          className="flex flex-wrap gap-2"
        >
          {TIME_OPTIONS.map((opt) => {
            const active = range === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setRange(opt.value)}
                className={`inline-flex h-9 items-center rounded-full border px-4 font-mono text-[13px] tracking-[0.04em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none ${
                  active
                    ? "border-[var(--twilight-lilac)] bg-[color-mix(in_srgb,var(--twilight-lilac)_15%,transparent)] text-[var(--starlight)]"
                    : "border-[color-mix(in_srgb,var(--starlight)_20%,transparent)] text-[color-mix(in_srgb,var(--starlight)_75%,transparent)] hover:border-[color-mix(in_srgb,var(--starlight)_40%,transparent)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-3 font-mono text-[12px] tracking-[0.08em] uppercase text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]">
          TOPICS
        </p>
        <div className="flex flex-wrap gap-2">
          {EXPLORE_TOPICS.map((topic) => {
            const active = topics.includes(topic);
            return (
              <button
                key={topic}
                type="button"
                aria-pressed={active}
                onClick={() => toggleTopic(topic)}
                className={`inline-flex h-9 items-center rounded-full border px-4 font-mono text-[13px] tracking-[0.04em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none ${
                  active
                    ? "border-[var(--twilight-lilac)] bg-[color-mix(in_srgb,var(--twilight-lilac)_15%,transparent)] text-[var(--starlight)]"
                    : "border-[color-mix(in_srgb,var(--starlight)_20%,transparent)] text-[color-mix(in_srgb,var(--starlight)_75%,transparent)] hover:border-[color-mix(in_srgb,var(--starlight)_40%,transparent)]"
                }`}
              >
                {topic}
              </button>
            );
          })}
        </div>
      </div>

      {!isDefaultState && (
        <button
          type="button"
          onClick={clearFilters}
          className="font-mono text-[12px] tracking-[0.08em] uppercase text-[var(--twilight-lilac)] underline underline-offset-4 hover:text-[var(--starlight)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)]"
        >
          Clear all
        </button>
      )}
    </div>
  );

  const countLabel = debouncedQuery
    ? `${total} result${total === 1 ? "" : "s"} for '${debouncedQuery}'`
    : `${total} item${total === 1 ? "" : "s"}`;

  return (
    <div className="relative min-h-screen">
      {/* Scroll darkness backdrop BELOW space-sky (-z-10) so stars remain visible */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20"
        style={{
          backgroundColor: "var(--ink)",
          opacity: shouldReduceMotion ? stepOpacity : smoothOpacity,
        }}
      />

      <main className="relative z-10 mx-auto w-full max-w-[1360px] px-5 pt-[104px] pb-24 md:px-6 lg:px-12">
        {/* Header block aligned with rail left edge + a6-nebula on right */}
        <header className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            <h1
              className="text-[clamp(32px,3.2vw,48px)] leading-none font-normal tracking-[0.08em] uppercase text-[var(--starlight)]"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              START EXPLORING
            </h1>
            <p className="mt-3 font-sans text-[18px] text-[color-mix(in_srgb,var(--starlight)_85%,transparent)]">
              Articles, videos and reports from across space, newest first.
            </p>
            <p className="mt-2 font-mono text-[13px] tracking-[0.08em] uppercase text-[color-mix(in_srgb,var(--starlight)_75%,transparent)]">
              LIVE FEED · Spaceflight News, NASA, ISRO, ESA
            </p>
          </div>
          <SideArt
            src="/assets/a6-nebula.png"
            width={360}
            height={220}
            mask="radial"
            className="ml-auto h-[200px] w-full max-w-[360px]"
            imgClassName="object-cover"
          />
        </header>

        {/* Tablet horizontal chip row */}
        <div className="mt-8 hidden overflow-x-auto pb-2 md:block lg:hidden">
          <div className="flex w-max items-center gap-2">
            {TYPE_OPTIONS.map((opt) => {
              const active = types.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleType(opt.value)}
                  className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 font-mono text-[11px] tracking-[0.08em] uppercase ${
                    active
                      ? "border-[var(--twilight-lilac)] bg-[color-mix(in_srgb,var(--twilight-lilac)_15%,transparent)] text-[var(--starlight)]"
                      : "border-[color-mix(in_srgb,var(--starlight)_20%,transparent)] text-[color-mix(in_srgb,var(--starlight)_75%,transparent)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <span
              aria-hidden="true"
              className="mx-1 h-4 w-px bg-[color-mix(in_srgb,var(--starlight)_15%,transparent)]"
            />
            {TIME_OPTIONS.map((opt) => {
              const active = range === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setRange(opt.value)}
                  className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 font-mono text-[11px] tracking-[0.08em] uppercase ${
                    active
                      ? "border-[var(--twilight-lilac)] bg-[color-mix(in_srgb,var(--twilight-lilac)_15%,transparent)] text-[var(--starlight)]"
                      : "border-[color-mix(in_srgb,var(--starlight)_20%,transparent)] text-[color-mix(in_srgb,var(--starlight)_75%,transparent)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <span
              aria-hidden="true"
              className="mx-1 h-4 w-px bg-[color-mix(in_srgb,var(--starlight)_15%,transparent)]"
            />
            {EXPLORE_TOPICS.map((topic) => {
              const active = topics.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTopic(topic)}
                  className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 font-mono text-[11px] tracking-[0.08em] uppercase ${
                    active
                      ? "border-[var(--twilight-lilac)] bg-[color-mix(in_srgb,var(--twilight-lilac)_15%,transparent)] text-[var(--starlight)]"
                      : "border-[color-mix(in_srgb,var(--starlight)_20%,transparent)] text-[color-mix(in_srgb,var(--starlight)_75%,transparent)]"
                  }`}
                >
                  {topic}
                </button>
              );
            })}
            {!isDefaultState && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-2 shrink-0 font-mono text-[11px] tracking-[0.08em] uppercase text-[var(--twilight-lilac)] underline underline-offset-4"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Main grid */}
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-[72px]">
          {/* Desktop sticky filter rail */}
          <aside
            aria-label="Filters"
            className="hidden self-start lg:sticky lg:top-[104px] lg:block lg:max-h-[calc(100dvh-120px)] lg:overflow-y-auto lg:pr-1"
          >
            <SideArt
              src="/assets/b2-bloom.png"
              width={120}
              height={120}
              mask="radial"
              className="mb-6 h-[120px] w-[120px]"
            />
            {renderFilterSections("rail")}
          </aside>

          {/* Feed column */}
          <section className="min-w-0">
            {/* Search + Sort (sticky on mobile) */}
            <div className="sticky top-[72px] z-20 -mx-5 bg-[color-mix(in_srgb,var(--ink)_85%,transparent)] px-5 py-3 backdrop-blur-sm md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
              <div className="relative">
                <label htmlFor="explore-search" className="sr-only">
                  Search space content
                </label>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  id="explore-search"
                  type="search"
                  value={rawQuery}
                  onChange={(e) => setRawQuery(e.target.value)}
                  placeholder="Search space content…"
                  className="h-[52px] w-full rounded-[12px] border border-[color-mix(in_srgb,var(--starlight)_15%,transparent)] bg-[color-mix(in_srgb,var(--starlight)_4%,transparent)] pr-10 pl-11 font-sans text-[17px] text-[var(--starlight)] placeholder:text-[color-mix(in_srgb,var(--starlight)_48%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--twilight-lilac)]"
                />
                {rawQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setRawQuery("")}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded px-1.5 py-0.5 font-mono text-base text-[color-mix(in_srgb,var(--starlight)_70%,transparent)] hover:text-[var(--starlight)] focus-visible:outline-2 focus-visible:outline-[var(--twilight-lilac)]"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div
                  role="group"
                  aria-label="Sort results"
                  className="inline-flex h-9 items-center rounded-lg border border-[color-mix(in_srgb,var(--starlight)_15%,transparent)] p-0.5"
                >
                  {(
                    [
                      { value: "newest", label: "Newest" },
                      { value: "oldest", label: "Oldest" },
                      { value: "relevant", label: "Most relevant" },
                    ] as const
                  ).map((opt) => {
                    const disabled =
                      opt.value === "relevant" && !debouncedQuery;
                    const active = effectiveSort === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={disabled}
                        aria-pressed={active}
                        onClick={() => setSort(opt.value)}
                        className={`inline-flex h-full items-center rounded-md px-3 font-mono text-[13px] tracking-[0.04em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none ${
                          disabled
                            ? "cursor-not-allowed text-[color-mix(in_srgb,var(--starlight)_30%,transparent)]"
                            : active
                              ? "bg-[color-mix(in_srgb,var(--violet-dusk)_30%,transparent)] text-[var(--starlight)]"
                              : "text-[color-mix(in_srgb,var(--starlight)_68%,transparent)] hover:text-[var(--starlight)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSheetOpen(true)}
                    className="inline-flex h-9 items-center rounded-full border border-[color-mix(in_srgb,var(--starlight)_20%,transparent)] px-3.5 font-mono text-[12px] tracking-[0.08em] uppercase text-[var(--starlight)] md:hidden"
                  >
                    Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                  </button>
                  <span className="font-mono text-[13px] tracking-[0.04em] text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]">
                    {countLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Live region for screen readers */}
            <div aria-live="polite" className="sr-only">
              {liveMessage}
            </div>

            {/* Results list */}
            <div className="mt-4">
              {loading ? (
                <div aria-busy="true" className="divide-y divide-[color-mix(in_srgb,var(--starlight)_10%,transparent)]">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="space-y-3 py-5">
                      <div
                        className={`h-3 w-20 rounded bg-[color-mix(in_srgb,var(--starlight)_8%,transparent)] ${
                          shouldReduceMotion ? "" : "animate-pulse"
                        }`}
                      />
                      <div
                        className={`h-5 w-4/5 rounded bg-[color-mix(in_srgb,var(--starlight)_8%,transparent)] ${
                          shouldReduceMotion ? "" : "animate-pulse"
                        }`}
                      />
                      <div
                        className={`h-3 w-40 rounded bg-[color-mix(in_srgb,var(--starlight)_8%,transparent)] ${
                          shouldReduceMotion ? "" : "animate-pulse"
                        }`}
                      />
                    </div>
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="border-t border-[color-mix(in_srgb,var(--starlight)_10%,transparent)] py-16 text-center">
                  <p className="font-sans text-lg text-[var(--starlight)]">
                    {debouncedQuery
                      ? `Nothing matches '${debouncedQuery}'.`
                      : "Nothing matches these filters."}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex h-10 items-center rounded-full border border-[color-mix(in_srgb,var(--starlight)_25%,transparent)] px-5 font-sans text-sm text-[var(--starlight)] hover:bg-[color-mix(in_srgb,var(--starlight)_8%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)]"
                    >
                      Clear filters
                    </button>
                    <Link
                      href={`/ask?q=${encodeURIComponent(debouncedQuery)}`}
                      className="inline-flex h-10 items-center rounded-full bg-[var(--starlight)] px-5 font-sans text-sm font-medium text-[var(--ink)] hover:bg-[var(--twilight-lilac)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)]"
                    >
                      Ask KŌTAI instead →
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[color-mix(in_srgb,var(--starlight)_8%,transparent)] border-t border-[color-mix(in_srgb,var(--starlight)_8%,transparent)]">
                  {groupFeed(items).map((block) => {
                    if (block.kind === "media") {
                      return <MediaGrid key={block.key} items={block.items} onOpen={setMediaItem} />;
                    }
                    const item = block.item;
                    const fresh = isNewItem(item.date);
                    return (
                      <motion.article
                        key={item.id}
                        initial={
                          shouldReduceMotion ? false : { opacity: 0, y: 8 }
                        }
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: "some" }}
                        transition={{ duration: 0.18 }}
                        onClick={() =>
                          window.open(item.url, "_blank", "noopener,noreferrer")
                        }
                        className={`group relative cursor-pointer py-6 transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--starlight)_4%,transparent)] focus-within:bg-[color-mix(in_srgb,var(--starlight)_4%,transparent)] motion-reduce:transition-none ${
                          fresh ? "pl-4" : ""
                        }`}
                      >
                        {fresh && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-0 left-0 w-[2px] bg-[var(--twilight-lilac)]"
                          />
                        )}
                        <div className="flex items-center gap-2 font-mono text-[12px] tracking-[0.08em] uppercase">
                          <span className="text-[color-mix(in_srgb,var(--starlight)_70%,transparent)]">
                            {getTypeLabel(item)}
                          </span>
                          {fresh && (
                            <span className="text-[var(--last-light)]">
                              NEW
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1.5 line-clamp-2 font-sans text-[22px] leading-[1.35] font-medium text-[var(--starlight)] normal-case tracking-normal underline-offset-4 group-hover:underline group-focus-within:underline">
                          {item.title}
                        </h2>
                        <p className="mt-1 font-mono text-[13px] tracking-[0.06em] uppercase text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]">
                          {item.source} · {formatDate(item.date)}
                        </p>
                        <p className="mt-2 hidden max-w-[900px] truncate font-sans text-[16px] text-[color-mix(in_srgb,var(--starlight)_75%,transparent)] md:block">
                          {item.description}
                        </p>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2.5 inline-flex items-center gap-1 font-sans text-[15px] text-[var(--twilight-lilac)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)]"
                        >
                          <span>Open source</span>
                          <span
                            aria-hidden="true"
                            className="inline-block transition-transform duration-150 group-hover:translate-x-[2px] group-hover:-translate-y-[2px] motion-reduce:transition-none"
                          >
                            ↗
                          </span>
                        </a>
                      </motion.article>
                    );
                  })}
                </div>
              )}

              {/* Loading more skeletons */}
              {loadingMore && (
                <div className="divide-y divide-[color-mix(in_srgb,var(--starlight)_10%,transparent)] border-t border-[color-mix(in_srgb,var(--starlight)_10%,transparent)]">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="space-y-3 py-5">
                      <div
                        className={`h-3 w-20 rounded bg-[color-mix(in_srgb,var(--starlight)_8%,transparent)] ${
                          shouldReduceMotion ? "" : "animate-pulse"
                        }`}
                      />
                      <div
                        className={`h-5 w-3/4 rounded bg-[color-mix(in_srgb,var(--starlight)_8%,transparent)] ${
                          shouldReduceMotion ? "" : "animate-pulse"
                        }`}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Error state */}
              {error && (
                <div className="border-t border-[color-mix(in_srgb,var(--starlight)_10%,transparent)] py-8 text-center">
                  <p className="font-mono text-[12px] text-[var(--starlight)]">
                    Couldn&apos;t load more.
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadPage(nextCursor ?? 0, items.length > 0)}
                    className="mt-3 font-mono text-[12px] tracking-[0.08em] uppercase text-[var(--twilight-lilac)] underline underline-offset-4 hover:text-[var(--starlight)]"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* End state */}
              {!loading && !loadingMore && !error && items.length > 0 && nextCursor === null && (
                <div className="border-t border-[color-mix(in_srgb,var(--starlight)_10%,transparent)] py-10 text-center font-mono text-[12px] text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]">
                  <p>You&apos;ve reached the start of the archive.</p>
                  <button
                    type="button"
                    onClick={() =>
                      window.scrollTo({
                        top: 0,
                        behavior: shouldReduceMotion ? "auto" : "smooth",
                      })
                    }
                    className="mt-3 text-[var(--twilight-lilac)] underline underline-offset-4 hover:text-[var(--starlight)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)]"
                  >
                    Back to top ↑
                  </button>
                </div>
              )}

              {/* Infinite scroll sentinel */}
              <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />
            </div>
          </section>
        </div>
      </main>

      {/* Image / video lightbox */}
      <MediaLightbox item={mediaItem} onClose={closeMedia} />

      {/* Mobile bottom sheet */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[color-mix(in_srgb,var(--ink)_65%,transparent)] md:hidden"
          onClick={() => setSheetOpen(false)}
        >
          <div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80vh] w-full overflow-y-auto rounded-t-[20px] border-t border-[color-mix(in_srgb,var(--starlight)_15%,transparent)] bg-[var(--ink)] p-6 outline-none"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                className="text-sm font-normal tracking-[0.08em] uppercase text-[var(--starlight)]"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                Filters
              </h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setSheetOpen(false)}
                className="font-mono text-lg text-[color-mix(in_srgb,var(--starlight)_70%,transparent)] hover:text-[var(--starlight)]"
              >
                ×
              </button>
            </div>
            {renderFilterSections("sheet")}
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-full bg-[var(--starlight)] font-sans text-sm font-semibold text-[var(--ink)] hover:bg-[var(--twilight-lilac)]"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
