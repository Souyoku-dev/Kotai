"use client";

// Explore media: NASA Image Library pictures and YouTube videos shown on the
// page as a masonry grid, opening in a lightbox (large image, or the video
// played through youtube-nocookie.com).
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ExploreItem } from "@/lib/mock/explore";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--twilight-lilac)]";

export function isMediaItem(item: ExploreItem): boolean {
  if (!item.thumbnail) return false;
  if (item.type === "video") return Boolean(item.videoId);
  return item.type === "other" && item.subtype === "gallery";
}

export type FeedBlock =
  | { kind: "media"; key: string; items: ExploreItem[] }
  | { kind: "row"; key: string; item: ExploreItem };

// Consecutive media items share one masonry block; everything else stays a row.
export function groupFeed(items: ExploreItem[]): FeedBlock[] {
  const blocks: FeedBlock[] = [];
  for (const item of items) {
    const last = blocks[blocks.length - 1];
    if (isMediaItem(item)) {
      if (last?.kind === "media") last.items.push(item);
      else blocks.push({ kind: "media", key: `media-${item.id}`, items: [item] });
    } else {
      blocks.push({ kind: "row", key: item.id, item });
    }
  }
  return blocks;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(d).toUpperCase();
}

// NASA's asset host keeps several sizes next to the thumbnail.
function nasaLarge(thumb: string) {
  return thumb.replace(/~thumb\.(jpe?g|png)$/i, "~large.$1");
}

// ---------- grid ----------

function MediaTile({ item, onOpen }: { item: ExploreItem; onOpen: (item: ExploreItem) => void }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const reduced = useReducedMotion();
  const video = item.type === "video";
  const skeleton = `bg-[color-mix(in_srgb,var(--starlight)_6%,transparent)] ${!loaded && !failed && !reduced ? "animate-pulse" : ""}`;

  return (
    <li className="mb-4 break-inside-avoid">
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-label={`${video ? "Play video" : "View image"}: ${item.title}`}
        className={`group block w-full overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--starlight)_12%,transparent)] bg-[color-mix(in_srgb,var(--starlight)_4%,transparent)] text-left transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--starlight)_8%,transparent)] motion-reduce:transition-none ${focusRing}`}
      >
        <span className={`relative block w-full overflow-hidden ${video ? "aspect-video" : ""} ${skeleton}`}>
          {failed ? (
            <span className="grid aspect-[4/3] place-items-center font-mono text-[11px] uppercase tracking-[0.1em] text-[color-mix(in_srgb,var(--starlight)_55%,transparent)]">
              Image unavailable
            </span>
          ) : video ? (
            <Image
              src={item.thumbnail!}
              alt=""
              fill
              loading="lazy"
              sizes="(min-width: 1024px) 280px, 50vw"
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
              className={`object-cover transition-opacity duration-300 motion-reduce:transition-none ${loaded ? "opacity-100" : "opacity-0"}`}
            />
          ) : (
            <Image
              src={item.thumbnail!}
              alt=""
              width={400}
              height={300}
              loading="lazy"
              sizes="(min-width: 1024px) 280px, 50vw"
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
              className={`block h-auto w-full transition-opacity duration-300 motion-reduce:transition-none ${loaded ? "opacity-100" : "opacity-0"}`}
            />
          )}
          {video && !failed ? (
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[color-mix(in_srgb,var(--ink)_70%,transparent)] text-[16px] text-[var(--starlight)] backdrop-blur-sm"
            >
              ▶
            </span>
          ) : null}
        </span>
        <span className="block p-3">
          <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[color-mix(in_srgb,var(--starlight)_55%,transparent)]">
            {video ? "Video" : "Image"} · {item.source}
          </span>
          <span className="mt-1 line-clamp-2 block font-sans text-[15px] leading-snug text-[var(--starlight)] group-hover:underline group-focus-visible:underline underline-offset-4">
            {item.title}
          </span>
          <span className="mt-1 block font-mono text-[11px] tracking-[0.06em] text-[color-mix(in_srgb,var(--starlight)_55%,transparent)]">
            {formatDate(item.date)}
          </span>
        </span>
      </button>
    </li>
  );
}

export function MediaGrid({ items, onOpen }: { items: ExploreItem[]; onOpen: (item: ExploreItem) => void }) {
  return (
    <ul className="columns-3 gap-4 py-6 max-md:columns-2 max-md:gap-3">
      {items.map((item) => (
        <MediaTile key={item.id} item={item} onOpen={onOpen} />
      ))}
    </ul>
  );
}

// ---------- lightbox ----------

function LightboxImage({ item }: { item: ExploreItem }) {
  const [src, setSrc] = useState(() => nasaLarge(item.thumbnail!));
  const [loaded, setLoaded] = useState(false);
  const reduced = useReducedMotion();
  return (
    <div
      className={`relative flex min-h-[240px] items-center justify-center overflow-hidden rounded-xl bg-[color-mix(in_srgb,var(--starlight)_5%,transparent)] ${!loaded && !reduced ? "animate-pulse" : ""}`}
    >
      <Image
        src={src}
        alt={item.title}
        width={1600}
        height={1200}
        sizes="(min-width: 1024px) 960px, 100vw"
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (src !== item.thumbnail) setSrc(item.thumbnail!);
        }}
        className={`block h-auto max-h-[64dvh] w-auto max-w-full object-contain transition-opacity duration-300 motion-reduce:transition-none ${loaded ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}

function Lightbox({ item, onClose }: { item: ExploreItem; onClose: () => void }) {
  const reduced = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const video = item.type === "video" && item.videoId;

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])')
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !dialogRef.current.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      requestAnimationFrame(() => prev?.focus());
    };
  }, [onClose]);

  const linkLabel = video ? "Open on YouTube" : item.source.startsWith("NASA") ? "Open on NASA" : "Open source";

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.18 }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[color-mix(in_srgb,var(--ink)_82%,transparent)] backdrop-blur-xl"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        className="relative max-h-[100dvh] w-full max-w-[1000px] overflow-y-auto px-6 py-6 max-md:px-3 max-md:py-4"
      >
        <div className="mb-3 flex justify-end">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`grid h-11 w-11 place-items-center rounded-full border border-[color-mix(in_srgb,var(--starlight)_20%,transparent)] bg-[color-mix(in_srgb,var(--starlight)_4%,transparent)] text-[20px] leading-none text-[var(--starlight)] hover:bg-[color-mix(in_srgb,var(--starlight)_10%,transparent)] ${focusRing}`}
          >
            ×
          </button>
        </div>
        <figure className="m-0 rounded-2xl border border-[color-mix(in_srgb,var(--starlight)_12%,transparent)] bg-[color-mix(in_srgb,var(--ink)_60%,transparent)] p-4">
          {video ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[var(--ink)]">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${item.videoId}?autoplay=1&rel=0`}
                title={item.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
          ) : (
            <LightboxImage item={item} />
          )}
          <figcaption className="mt-4">
            <p className="font-sans text-[17px] leading-snug text-[var(--starlight)]">{item.title}</p>
            <p className="mt-1 font-mono text-[12px] tracking-[0.06em] uppercase text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]">
              {formatDate(item.date)}
              {item.credit ? ` · Credit: ${item.credit}` : ""}
            </p>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-3 inline-flex items-center gap-1 font-sans text-[15px] text-[var(--twilight-lilac)] hover:text-[var(--starlight)] ${focusRing}`}
            >
              {linkLabel} <span aria-hidden="true">↗</span>
            </a>
          </figcaption>
        </figure>
      </div>
    </motion.div>
  );
}

const noopSubscribe = () => () => {};

export function MediaLightbox({ item, onClose }: { item: ExploreItem | null; onClose: () => void }) {
  // Portals only after hydration, so server and client markup match.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>{item ? <Lightbox key={item.id} item={item} onClose={onClose} /> : null}</AnimatePresence>,
    document.body
  );
}
