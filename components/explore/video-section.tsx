"use client";

// Videos tab: one big player on top and a grid of thumbnails below. The player
// shows a still until it is clicked, then loads the youtube-nocookie.com embed.
// Clicking a thumbnail swaps the video in the player.
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { ExploreItem } from "@/lib/mock/explore";
import { FOCUS, Reveal, VideoCard, timeAgo } from "./explore-cards";

const PAGE = 12;

interface VideoSectionProps {
  videos: ExploreItem[];
  now: number;
  selectedId: string | null;
  autoplay: boolean;
  onSelect: (item: ExploreItem) => void;
}

function Player({ video, now, autoplay }: { video: ExploreItem; now: number; autoplay: boolean }) {
  // Starts as a still image; the embed loads only once someone presses play.
  const [playing, setPlaying] = useState(autoplay);

  return (
    <figure className="m-0 overflow-hidden rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-strong)] backdrop-blur-[14px]">
      <div className="relative aspect-video w-full bg-[var(--ink)]">
        {playing ? (
          <iframe
            key={video.videoId}
            src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0`}
            title={video.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play video: ${video.title}`}
            className={`group absolute inset-0 h-full w-full ${FOCUS} focus-visible:outline-offset-[-3px]`}
          >
            {video.thumbnail ? (
              <Image
                src={video.thumbnail}
                alt=""
                fill
                sizes="(min-width: 1152px) 1100px, 100vw"
                className="object-cover"
              />
            ) : null}
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[var(--glass-border-hover)] bg-[color-mix(in_srgb,var(--ink)_70%,transparent)] text-[26px] text-[var(--starlight)] transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100 max-md:h-14 max-md:w-14 max-md:text-[18px]"
            >
              ▶
            </span>
          </button>
        )}
      </div>
      <figcaption className="flex flex-wrap items-end justify-between gap-4 p-6 max-md:p-4">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[12px] tracking-[0.06em] text-[color-mix(in_srgb,var(--starlight)_72%,transparent)] uppercase">
            {video.credit?.replace(/ on YouTube$/, "") ?? video.source}
            {now ? ` · ${timeAgo(video.date, now)}` : ""}
          </p>
          <h2 className="mt-1 font-sans text-[clamp(18px,1.8vw,24px)] leading-snug font-semibold tracking-normal text-[var(--starlight)] normal-case">
            {video.title}
          </h2>
        </div>
        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex shrink-0 items-center gap-1 rounded-sm font-sans text-[15px] text-[var(--twilight-lilac)] underline underline-offset-4 hover:text-[var(--starlight)] ${FOCUS}`}
        >
          Open on YouTube <span aria-hidden="true">↗</span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </figcaption>
    </figure>
  );
}

export function VideoSection({ videos, now, selectedId, autoplay, onSelect }: VideoSectionProps) {
  const [visible, setVisible] = useState(PAGE);
  const playerRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const current = videos.find((v) => v.id === selectedId) ?? videos[0];

  // Bring the player into view when the video changes (not on first show).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = (playerRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 170;
    window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
  }, [selectedId]);

  if (!current) return null;
  const rest = videos.slice(0, visible);

  return (
    <div className="flex flex-col gap-10">
      <div ref={playerRef}>
        <Player key={current.id} video={current} now={now} autoplay={autoplay} />
      </div>

      <section aria-labelledby="more-videos-heading">
        <h2
          id="more-videos-heading"
          className="font-mono text-[12px] tracking-[0.2em] text-[var(--twilight-lilac)] uppercase"
        >
          More videos · {videos.length}
        </h2>
        <ul className="mt-4 grid grid-cols-4 gap-4 max-xl:grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {rest.map((video) => (
            <li key={video.id}>
              <Reveal className="h-full">
                <VideoCard
                  item={video}
                  now={now}
                  compact
                  active={video.id === current.id}
                  onPlay={onSelect}
                />
              </Reveal>
            </li>
          ))}
        </ul>
        {visible < videos.length ? (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setVisible((v) => v + PAGE)}
              className={`rounded-full border border-[var(--glass-border-hover)] bg-[var(--glass-bg-strong)] px-6 py-3 font-sans text-[15px] text-[var(--starlight)] transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--twilight-lilac)_18%,transparent)] motion-reduce:transition-none ${FOCUS}`}
            >
              Load more videos
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
