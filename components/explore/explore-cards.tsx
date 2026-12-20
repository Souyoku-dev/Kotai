"use client";

// Explore cards: the featured story, news cards, image tiles, video cards and
// launch cards. Every card is one link or one button, so the whole card is
// clickable and has one clear focus ring.
import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { ExploreItem } from "@/lib/mock/explore";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)]";

const CARD =
  "group block h-full w-full overflow-hidden rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-strong)] text-left backdrop-blur-[14px] transition-[border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--glass-border-hover)] hover:shadow-[0_0_32px_var(--glass-glow)] motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const META =
  "font-mono text-[12px] tracking-[0.06em] text-[color-mix(in_srgb,var(--starlight)_72%,transparent)] uppercase";

const SKELETON =
  "bg-[color-mix(in_srgb,var(--starlight)_7%,transparent)] animate-pulse motion-reduce:animate-none";

// ---------- helpers ----------

export function timeAgo(iso: string, now: number): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t) || !now) return "";
  const diff = (t - now) / 1000;
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.35, "week"],
    [12, "month"],
    [Number.POSITIVE_INFINITY, "year"],
  ];
  let value = diff;
  for (const [size, unit] of steps) {
    if (Math.abs(value) < size) return rtf.format(Math.round(value), unit);
    value /= size;
  }
  return "";
}

function formatLaunchDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

// A stable, varied shape for each image tile, so the masonry has rhythm and
// the space is reserved before the picture loads.
const TILE_RATIOS = ["4 / 5", "1 / 1", "4 / 3", "3 / 4", "16 / 10"] as const;
function tileRatio(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return TILE_RATIOS[h % TILE_RATIOS.length];
}

export function estimateHeight(item: ExploreItem): number {
  if (item.type === "video") return 0.9;
  if (item.subtype === "gallery") {
    const [w, h] = tileRatio(item.id).split(" / ").map(Number);
    return h / w;
  }
  if (item.subtype === "launch") return 0.7;
  return item.image ? 1.15 : 0.6;
}

/** Reveals a card once as it scrolls into view: fade and a 14px rise. */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function NewsImage({
  src,
  alt,
  sizes,
  priority = false,
  className = "",
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");
  if (state === "failed") return null;
  return (
    <div className={`relative overflow-hidden ${state === "loading" ? SKELETON : ""} ${className}`}>
      {/* News images come from many hosts, so they are shown unoptimised. */}
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        sizes={sizes}
        priority={priority}
        loading={priority ? undefined : "lazy"}
        onLoad={() => setState("loaded")}
        onError={() => setState("failed")}
        className={`object-cover transition-[opacity,transform] duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${state === "loaded" ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}

// ---------- featured ----------

export function FeaturedCard({ item, now }: { item: ExploreItem; now: number }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${CARD} grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] max-lg:grid-cols-1 ${FOCUS}`}
    >
      {item.image ? (
        <NewsImage
          src={item.image}
          alt=""
          sizes="(min-width: 1024px) 680px, 100vw"
          priority
          className="aspect-[16/10] h-full min-h-[280px] max-lg:min-h-0"
        />
      ) : null}
      <div className={`flex flex-col justify-center gap-4 p-8 max-md:p-6 ${item.image ? "" : "col-span-full"}`}>
        <p className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase">
          Top story
        </p>
        <h2 className="font-sans text-[clamp(22px,2.4vw,32px)] leading-tight font-semibold tracking-normal text-[var(--starlight)] normal-case">
          {item.title}
        </h2>
        <p className="line-clamp-3 font-sans text-[16px] leading-relaxed text-[color-mix(in_srgb,var(--starlight)_82%,transparent)]">
          {item.description}
        </p>
        <p className={META}>
          {item.source}
          {now ? ` · ${timeAgo(item.date, now)}` : ""}
        </p>
        <span className="inline-flex items-center gap-1 font-sans text-[15px] text-[var(--twilight-lilac)] group-hover:text-[var(--starlight)]">
          Read the story <span aria-hidden="true">↗</span>
          <span className="sr-only">(opens in a new tab)</span>
        </span>
      </div>
    </a>
  );
}

export function FeaturedSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] overflow-hidden rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] max-lg:grid-cols-1">
      <div className={`aspect-[16/10] min-h-[280px] max-lg:min-h-0 ${SKELETON}`} />
      <div className="flex flex-col justify-center gap-4 p-8">
        <div className={`h-3 w-24 rounded ${SKELETON}`} />
        <div className={`h-8 w-full rounded ${SKELETON}`} />
        <div className={`h-8 w-3/4 rounded ${SKELETON}`} />
        <div className={`h-4 w-full rounded ${SKELETON}`} />
        <div className={`h-4 w-2/3 rounded ${SKELETON}`} />
      </div>
    </div>
  );
}

// ---------- news ----------

export function NewsCard({ item, now }: { item: ExploreItem; now: number }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${CARD} flex flex-col ${FOCUS}`}
    >
      {item.image ? (
        <NewsImage
          src={item.image}
          alt=""
          sizes="(min-width: 1024px) 360px, (min-width: 768px) 45vw, 100vw"
          className="aspect-[16/9] w-full"
        />
      ) : null}
      <div className="flex flex-col gap-2 p-5">
        <p className={META}>
          {item.subtype === "report" ? "Report · " : ""}
          {item.source}
          {now ? ` · ${timeAgo(item.date, now)}` : ""}
        </p>
        <h3 className="line-clamp-3 font-sans text-[18px] leading-snug font-semibold tracking-normal text-[var(--starlight)] normal-case group-hover:text-[var(--twilight-lilac)]">
          {item.title}
          <span className="sr-only"> (opens in a new tab)</span>
        </h3>
        <p className="line-clamp-2 font-sans text-[15px] leading-relaxed text-[color-mix(in_srgb,var(--starlight)_80%,transparent)]">
          {item.description}
        </p>
      </div>
    </a>
  );
}

// ---------- images ----------

export function ImageTile({ item, onOpen }: { item: ExploreItem; onOpen: (item: ExploreItem) => void }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      aria-label={`View image: ${item.title}`}
      className={`${CARD} relative ${FOCUS}`}
    >
      <div
        className={`relative w-full overflow-hidden ${!loaded && !failed ? SKELETON : ""}`}
        style={{ aspectRatio: tileRatio(item.id) }}
      >
        {item.thumbnail && !failed ? (
          <Image
            src={item.thumbnail}
            alt=""
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 768px) 45vw, 100vw"
            loading="lazy"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`object-cover transition-[opacity,transform] duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${loaded ? "opacity-100" : "opacity-0"}`}
          />
        ) : null}
      </div>
      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[color-mix(in_srgb,var(--ink)_92%,transparent)] via-[color-mix(in_srgb,var(--ink)_60%,transparent)] to-transparent p-4 pt-10">
        <p className="line-clamp-2 font-sans text-[15px] leading-snug font-medium text-[var(--starlight)]">
          {item.title}
        </p>
        <p className={`mt-1 ${META}`}>{item.credit ?? item.source}</p>
      </div>
    </button>
  );
}

// ---------- videos ----------

export function VideoCard({
  item,
  now,
  onPlay,
  active = false,
  compact = false,
}: {
  item: ExploreItem;
  now: number;
  onPlay: (item: ExploreItem) => void;
  active?: boolean;
  compact?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  return (
    <button
      type="button"
      onClick={() => onPlay(item)}
      aria-label={`Play video: ${item.title}`}
      aria-current={active ? "true" : undefined}
      className={`${CARD} flex flex-col ${active ? "border-[var(--twilight-lilac)]" : ""} ${FOCUS}`}
    >
      <div className={`relative aspect-video w-full overflow-hidden ${loaded ? "" : SKELETON}`}>
        {item.thumbnail ? (
          <Image
            src={item.thumbnail}
            alt=""
            fill
            sizes={compact ? "(min-width: 1024px) 280px, 50vw" : "(min-width: 1024px) 360px, 100vw"}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            className={`object-cover transition-[opacity,transform] duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${loaded ? "opacity-100" : "opacity-0"}`}
          />
        ) : null}
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[var(--glass-border-hover)] bg-[color-mix(in_srgb,var(--ink)_70%,transparent)] text-[16px] text-[var(--starlight)] transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        >
          ▶
        </span>
        {active ? (
          <span className="absolute top-2 left-2 rounded-full bg-[var(--twilight-lilac)] px-2.5 py-0.5 font-mono text-[11px] tracking-[0.08em] text-[var(--ink)] uppercase">
            Playing
          </span>
        ) : null}
      </div>
      <div className={`flex flex-col gap-1.5 ${compact ? "p-3" : "p-5"}`}>
        <p className={META}>
          {item.credit?.replace(/ on YouTube$/, "") ?? item.source}
          {now ? ` · ${timeAgo(item.date, now)}` : ""}
        </p>
        <p
          className={`line-clamp-2 font-sans leading-snug font-semibold text-[var(--starlight)] group-hover:text-[var(--twilight-lilac)] ${compact ? "text-[15px]" : "text-[17px]"}`}
        >
          {item.title}
        </p>
      </div>
    </button>
  );
}

// ---------- launches ----------

export function LaunchCard({ item, now }: { item: ExploreItem; now: number }) {
  return (
    <Link href={item.url} className={`${CARD} flex flex-col gap-3 p-5 ${FOCUS}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[12px] tracking-[0.14em] text-[var(--twilight-lilac)] uppercase">
          {now ? timeAgo(item.date, now) : "Upcoming"}
        </p>
        {item.status ? (
          <span className="truncate rounded-full border border-[var(--glass-border)] px-2.5 py-0.5 font-mono text-[11px] tracking-[0.06em] text-[color-mix(in_srgb,var(--starlight)_80%,transparent)]">
            {item.status}
          </span>
        ) : null}
      </div>
      <h3 className="line-clamp-2 font-sans text-[18px] leading-snug font-semibold tracking-normal text-[var(--starlight)] normal-case group-hover:text-[var(--twilight-lilac)]">
        {item.title}
      </h3>
      <p className="font-sans text-[15px] text-[var(--starlight)]">{formatLaunchDate(item.date)}</p>
      <p className="line-clamp-2 font-sans text-[14px] leading-relaxed text-[color-mix(in_srgb,var(--starlight)_78%,transparent)]">
        {[item.credit, item.place].filter(Boolean).join(" · ")}
      </p>
      <span className="mt-auto font-sans text-[14px] text-[var(--twilight-lilac)] group-hover:text-[var(--starlight)]">
        Ask KŌTAI about it →
      </span>
    </Link>
  );
}

// ---------- skeletons ----------

export function CardSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)]">
      <div className={`${tall ? "aspect-[4/5]" : "aspect-[16/9]"} w-full ${SKELETON}`} />
      <div className="flex flex-col gap-3 p-5">
        <div className={`h-3 w-1/3 rounded ${SKELETON}`} />
        <div className={`h-5 w-full rounded ${SKELETON}`} />
        <div className={`h-4 w-4/5 rounded ${SKELETON}`} />
      </div>
    </div>
  );
}
