"use client";

// "Watch next": a few videos that match the question, shown under an answer.
// Picks come from /api/videos (YouTube search when a key is set, otherwise
// NASA's video library and the space channels' feeds). A card plays inline
// when pressed; nothing loads from YouTube until then.
import { useEffect, useState } from "react";
import Image from "next/image";
import { ExternalLink, Play } from "lucide-react";
import type { Video } from "@/lib/videos";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ask-accent)]";

function Player({ video }: { video: Video }) {
  if (video.kind === "youtube" && video.videoId) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0`}
        title={video.title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        className="absolute inset-0 h-full w-full border-0"
      />
    );
  }
  return (
    <video
      src={video.src}
      poster={video.thumbnail}
      controls
      autoPlay
      playsInline
      className="absolute inset-0 h-full w-full bg-[var(--ink)] object-contain"
    />
  );
}

function VideoCard({ video }: { video: Video }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className="m-0 w-[15.5rem] shrink-0 snap-start overflow-hidden max-sm:w-[min(78vw,17rem)] rounded-[var(--ask-radius-sm)] border border-[var(--ask-line)] bg-[var(--ask-surface)]">
      <div className="relative aspect-video w-full bg-[var(--ink)]">
        {playing ? (
          <Player video={video} />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play video: ${video.title}`}
            className={`group absolute inset-0 h-full w-full ${FOCUS}`}
          >
            {video.thumbnail ? (
              <Image src={video.thumbnail} alt="" fill sizes="248px" className="object-cover" />
            ) : null}
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[var(--glass-border-hover)] bg-[color-mix(in_srgb,var(--ink)_70%,transparent)] text-[var(--starlight)] transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            >
              <Play size={16} fill="currentColor" />
            </span>
          </button>
        )}
      </div>
      <figcaption className="flex items-start gap-2 px-3 py-2.5">
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[13.5px] leading-snug text-[var(--starlight)]">{video.title}</span>
          <span className="mt-1 block truncate text-[12px] text-[var(--ask-faint)]">{video.channel}</span>
        </span>
        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${video.title} in a new tab`}
          className={`mt-0.5 shrink-0 rounded-md p-1 text-[var(--ask-faint)] max-md:-mt-2 max-md:-mr-2 max-md:grid max-md:size-11 max-md:place-items-center hover:text-[var(--starlight)] ${FOCUS}`}
        >
          <ExternalLink size={14} />
        </a>
      </figcaption>
    </figure>
  );
}

export function AnswerVideos({ query }: { query: string }) {
  const [videos, setVideos] = useState<Video[] | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/videos?q=${encodeURIComponent(query)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : { videos: [] }))
      .then((d: { videos?: Video[] }) => setVideos(d.videos ?? []))
      .catch(() => {
        if (!ctrl.signal.aborted) setVideos([]);
      });
    return () => ctrl.abort();
  }, [query]);

  if (videos === null) {
    return (
      <div className="mt-6" aria-hidden="true">
        <div className="mb-3 h-3 w-24 rounded bg-[var(--ask-line)]" />
        <div className="flex gap-3 overflow-hidden">
          {[0, 1, 2].map((k) => (
            <div key={k} className="aspect-video w-[15.5rem] shrink-0 rounded-[var(--ask-radius-sm)] bg-[var(--ask-line)] motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
    );
  }
  if (videos.length === 0) return null;

  return (
    <section aria-label="Videos to watch next" className="mt-6">
      <h4 className="mb-3 text-[12px] font-medium tracking-[0.1em] text-[var(--ask-faint)] uppercase">Watch next</h4>
      <div className="ask-rail -mx-1 flex snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto overscroll-x-contain px-1 pb-1 max-md:-mx-4 max-md:scroll-px-4 max-md:px-4">
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} />
        ))}
      </div>
    </section>
  );
}
