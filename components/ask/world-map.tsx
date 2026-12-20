"use client";

// World map for the ISS charts: Natural Earth land (world-atlas 110m) drawn as
// SVG paths in an equirectangular projection (x = lon + 180, y = 90 − lat),
// the last 90 minutes of ground track with a fading tail, and the ISS now.
import { useEffect, useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

type LatLon = { lat: number; lon: number };

// ---------- land paths (built once, shared by every map) ----------

let landPromise: Promise<string> | null = null;

function project(lon: number, lat: number) {
  return `${(lon + 180).toFixed(2)} ${(90 - lat).toFixed(2)}`;
}

// Rings that cross the antimeridian are unwrapped so they stay continuous; the
// map then draws three copies (−360, 0, +360) clipped to the frame. A ring that
// winds all the way round (Antarctica) is closed along the pole.
function ringPath(ring: number[][]): string {
  if (ring.length < 3) return "";
  const pts: [number, number][] = [[ring[0][0], ring[0][1]]];
  let offset = 0;
  for (let i = 1; i < ring.length; i++) {
    const delta = ring[i][0] - ring[i - 1][0];
    if (delta > 180) offset -= 360;
    else if (delta < -180) offset += 360;
    pts.push([ring[i][0] + offset, ring[i][1]]);
  }
  if (Math.abs(offset) >= 180) {
    const meanLat = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const pole = meanLat < 0 ? -90 : 90;
    pts.push([pts[pts.length - 1][0], pole], [pts[0][0], pole]);
  }
  return `M${pts.map(([lon, lat]) => project(lon, lat)).join("L")}Z`;
}

function loadLand(): Promise<string> {
  if (!landPromise) {
    landPromise = Promise.all([
      import("world-atlas/land-110m.json"),
      import("topojson-client"),
    ]).then(([atlasModule, topo]) => {
      const atlas = (atlasModule as { default?: unknown }).default ?? atlasModule;
      const topology = atlas as import("topojson-client").Topology;
      const geo = topo.feature(topology, topology.objects.land);
      const features = geo.type === "FeatureCollection" ? geo.features : [geo];
      const parts: string[] = [];
      for (const f of features) {
        const g = f.geometry;
        if (!g) continue;
        const polygons =
          g.type === "Polygon"
            ? [g.coordinates as number[][][]]
            : g.type === "MultiPolygon"
              ? (g.coordinates as number[][][][])
              : [];
        for (const poly of polygons) for (const ring of poly) parts.push(ringPath(ring));
      }
      return parts.join("");
    });
    landPromise.catch(() => {
      landPromise = null;
    });
  }
  return landPromise;
}

function useLand() {
  const [d, setD] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    loadLand()
      .then((path) => {
        if (live) setD(path);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return d;
}

// ---------- ground track ----------

const RAD = Math.PI / 180;

function toVec({ lat, lon }: LatLon): [number, number, number] {
  return [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
}

function toLatLon([x, y, z]: [number, number, number]): LatLon {
  return { lat: Math.atan2(z, Math.hypot(x, y)) / RAD, lon: Math.atan2(y, x) / RAD };
}

// Points along the great circle from a to b (drawing only; the data points stay as fetched).
function slerp(a: LatLon, b: LatLon, steps: number): LatLon[] {
  const va = toVec(a);
  const vb = toVec(b);
  const dot = Math.min(1, Math.max(-1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]));
  const omega = Math.acos(dot);
  if (omega < 1e-6) return [a, b];
  const out: LatLon[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s1 = Math.sin((1 - t) * omega) / Math.sin(omega);
    const s2 = Math.sin(t * omega) / Math.sin(omega);
    out.push(toLatLon([s1 * va[0] + s2 * vb[0], s1 * va[1] + s2 * vb[1], s1 * va[2] + s2 * vb[2]]));
  }
  return out;
}

// One polyline per stretch between fetched points, longitudes kept continuous.
function trackSegments(track: LatLon[]): { points: string; opacity: number }[] {
  if (track.length < 2) return [];
  const segments: { points: string; opacity: number }[] = [];
  let prevLon = track[0].lon;
  let offset = 0;
  const n = track.length - 1;
  for (let i = 0; i < n; i++) {
    const pts = slerp(track[i], track[i + 1], 8);
    const coords: string[] = [];
    pts.forEach((p, j) => {
      if (i > 0 || j > 0) {
        const delta = p.lon - prevLon;
        if (delta > 180) offset -= 360;
        else if (delta < -180) offset += 360;
      }
      prevLon = p.lon;
      coords.push(project(p.lon + offset, p.lat).replace(" ", ","));
    });
    segments.push({ points: coords.join(" "), opacity: 0.12 + 0.88 * ((i + 1) / n) });
  }
  return segments;
}

// ---------- the map ----------

const COPIES = [-360, 0, 360];

export function WorldMap({
  now,
  track = [],
  compact = false,
  label,
}: {
  now: LatLon;
  track?: LatLon[];
  compact?: boolean;
  label?: string;
}) {
  const land = useLand();
  const reduced = useReducedMotion();
  const clipId = useId().replace(/:/g, "");
  const segments = trackSegments(track);
  const x = now.lon + 180;
  const y = 90 - now.lat;

  return (
    <svg
      viewBox="0 0 360 180"
      className="block h-auto w-full"
      role={compact ? undefined : "img"}
      aria-label={compact ? undefined : label}
      aria-hidden={compact ? true : undefined}
    >
      <defs>
        <clipPath id={`map-${clipId}`}>
          <rect x={0} y={0} width={360} height={180} rx={compact ? 6 : 4} />
        </clipPath>
      </defs>
      <g clipPath={`url(#map-${clipId})`}>
        <rect
          x={0}
          y={0}
          width={360}
          height={180}
          style={{ fill: "color-mix(in srgb, var(--starlight) 2%, transparent)" }}
        />
        {!compact ? (
          <line
            x1={0}
            y1={90}
            x2={360}
            y2={90}
            strokeWidth={0.4}
            strokeDasharray="2 3"
            style={{ stroke: "color-mix(in srgb, var(--starlight) 14%, transparent)" }}
          />
        ) : null}
        {land
          ? COPIES.map((dx) => (
              <path
                key={`land-${dx}`}
                d={land}
                transform={`translate(${dx} 0)`}
                fillRule="evenodd"
                strokeWidth={compact ? 0.4 : 0.35}
                strokeLinejoin="round"
                style={{
                  fill: "color-mix(in srgb, var(--starlight) 8%, transparent)",
                  stroke: "color-mix(in srgb, var(--starlight) 20%, transparent)",
                }}
              />
            ))
          : null}
        {COPIES.map((dx) => (
          <g key={`track-${dx}`} transform={`translate(${dx} 0)`}>
            {segments.map((s, i) => (
              <polyline
                key={i}
                points={s.points}
                fill="none"
                strokeWidth={compact ? 2 : 1.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={s.opacity}
                style={{ stroke: "var(--horizon-pink)" }}
              />
            ))}
          </g>
        ))}
        <circle cx={x} cy={y} r={compact ? 9 : 7} style={{ fill: "color-mix(in srgb, var(--last-light) 22%, transparent)" }} />
        {!compact && !reduced ? (
          <motion.circle
            cx={x}
            cy={y}
            fill="none"
            strokeWidth={0.8}
            style={{ stroke: "var(--last-light)" }}
            initial={{ r: 3, opacity: 0.9 }}
            animate={{ r: 13, opacity: 0 }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
          />
        ) : null}
        <circle cx={x} cy={y} r={compact ? 4 : 2.8} style={{ fill: "var(--last-light)" }} />
      </g>
    </svg>
  );
}
