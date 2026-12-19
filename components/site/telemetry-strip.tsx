"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

interface TelemetryData {
  issVelocityKms: string | null;
  earthEventsOpen: number | null;
  nextLaunchIn: string | null;
  asteroidsWeek: number | null;
  status: "LIVE" | "CACHED";
}

export function TelemetryStrip() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [data, setData] = useState<TelemetryData | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await fetch("/api/telemetry", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as TelemetryData;
        if (!active) return;
        setData(json);
        setVisible(true);
      } catch {
        // Keep last value if network drops; never show fake numbers.
      }
    }

    load();
    const id = setInterval(load, 5 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const isLive = data?.status === "LIVE";

  return (
    <aside
      aria-label="Live orbital telemetry"
      className="fixed inset-x-0 bottom-0 z-40 border-t font-mono text-[11px] uppercase tracking-[0.16em] tabular-nums"
      style={{
        borderColor: "color-mix(in srgb, var(--starlight) 15%, transparent)",
        backgroundColor: "color-mix(in srgb, var(--ink) 55%, transparent)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        color: "var(--starlight)",
      }}
    >
      <div
        className={`mx-auto flex h-9 max-w-[1440px] items-center justify-between gap-6 overflow-x-auto px-6 whitespace-nowrap ${
          prefersReducedMotion ? "" : "transition-opacity duration-500"
        }`}
        style={{ opacity: visible || !data ? 1 : 0.6 }}
      >
        <div className="flex items-center gap-4">
          <span>
            <span className="opacity-60">ISS Velocity </span>
            <span>{data?.issVelocityKms ? `${data.issVelocityKms} km/s` : "—"}</span>
          </span>
          <span aria-hidden="true" className="opacity-30">
            ·
          </span>
          <span>
            <span className="opacity-60">Asteroids This Week </span>
            <span>{data?.asteroidsWeek !== null && data?.asteroidsWeek !== undefined ? data.asteroidsWeek : "—"}</span>
          </span>
          <span aria-hidden="true" className="opacity-30">
            ·
          </span>
          <span>
            <span className="opacity-60">Earth Events Open </span>
            <span>{data?.earthEventsOpen !== null && data?.earthEventsOpen !== undefined ? data.earthEventsOpen : "—"}</span>
          </span>
          <span aria-hidden="true" className="opacity-30">
            ·
          </span>
          <span>
            <span className="opacity-60">Next Launch </span>
            <span>{data?.nextLaunchIn ?? "—"}</span>
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <span className="opacity-85">✓ Verified</span>
          <span aria-hidden="true" className="opacity-30">
            ·
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 ${prefersReducedMotion ? "" : "animate-pulse"}`}
              style={{
                backgroundColor: isLive ? "var(--last-light)" : "var(--starlight)",
                opacity: isLive ? 1 : 0.5,
              }}
            />
            <span>{data?.status ?? "SYNC"}</span>
          </span>
        </div>
      </div>
    </aside>
  );
}
