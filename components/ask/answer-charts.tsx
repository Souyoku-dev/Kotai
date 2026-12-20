"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Chart, ChartBar, TimelineItem } from "@/lib/agents/charter";
import type { Fact } from "@/lib/mock/ask";

const fmt = new Intl.NumberFormat("en-IN");
const fmtCompact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

// ---------- colours: read from CSS variables (recharts needs real values) ----------

const CHART_VARS = ["--violet-dusk", "--last-light", "--starlight", "--ink"] as const;
const noopSubscribe = () => () => {};

function useChartColours() {
  const snapshot = useSyncExternalStore(
    noopSubscribe,
    () => {
      const style = getComputedStyle(document.documentElement);
      return CHART_VARS.map((name) => style.getPropertyValue(name).trim()).join("|");
    },
    () => ""
  );
  const [violetDusk, lastLight, starlight, ink] = snapshot.split("|");
  return { ready: snapshot !== "", violetDusk, lastLight, starlight, ink };
}

// ---------- shared card ----------

function ChartCard({
  title,
  subtitle,
  source,
  wide,
  children,
}: {
  title: string;
  subtitle?: string;
  source: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.figure
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduced ? 0 : 0.18 }}
      className={`m-0 min-w-0 rounded-2xl border p-4 ${wide ? "md:col-span-2" : ""}`}
      style={{
        backgroundColor: "color-mix(in srgb, var(--starlight) 4%, transparent)",
        borderColor: "color-mix(in srgb, var(--starlight) 15%, transparent)",
        color: "var(--starlight)",
      }}
    >
      <figcaption className="font-sans text-[14px] leading-snug" style={{ color: "var(--starlight)" }}>
        {title}
        {subtitle ? (
          <span
            className="font-mono ml-2 text-[11px] tracking-[0.06em]"
            style={{ color: "color-mix(in srgb, var(--starlight) 60%, transparent)" }}
          >
            {subtitle}
          </span>
        ) : null}
      </figcaption>
      <div className="mt-3">{children}</div>
      <p
        className="font-mono mt-3 text-[10px] tracking-[0.12em] uppercase"
        style={{ color: "color-mix(in srgb, var(--starlight) 60%, transparent)" }}
      >
        Source · {source}
      </p>
    </motion.figure>
  );
}

// ---------- bar chart ----------

function isConstant(bar: ChartBar) {
  return bar.factId.startsWith("constant:");
}

function splitLabel(label: string): [string, string] {
  const colon = label.indexOf(": ");
  if (colon > 0) return [label.slice(0, colon), label.slice(colon + 2)];
  const paren = label.indexOf(" (");
  if (paren > 0) return [label.slice(0, paren), label.slice(paren + 1)];
  return [label, ""];
}

function clip(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

function BarTick({
  x,
  y,
  payload,
  colour,
}: {
  x?: number | string;
  y?: number | string;
  payload?: { value: string };
  colour: string;
}) {
  const [first, second] = splitLabel(String(payload?.value ?? ""));
  return (
    <text
      x={Number(x)}
      y={Number(y)}
      textAnchor="end"
      fill={colour}
      fillOpacity={0.6}
      fontSize={11}
      fontFamily="var(--font-geist-mono), monospace"
    >
      <tspan x={Number(x) - 6} dy={second ? -2 : 4}>
        {clip(first, 16)}
      </tspan>
      {second ? (
        <tspan x={Number(x) - 6} dy={13}>
          {clip(second, 16)}
        </tspan>
      ) : null}
    </text>
  );
}

function BarTooltip({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ChartBar }>;
  unit: string;
}) {
  const bar = payload?.[0]?.payload;
  if (!active || !bar) return null;
  return (
    <div
      className="rounded-lg border px-3 py-2 text-xs"
      style={{
        backgroundColor: "color-mix(in srgb, var(--ink) 92%, var(--dusk-blue))",
        borderColor: "color-mix(in srgb, var(--starlight) 15%, transparent)",
        color: "var(--starlight)",
      }}
    >
      <p className="font-sans">{bar.label}</p>
      <p className="font-mono mt-1 text-[13px]">
        {fmt.format(bar.value)} {unit}
      </p>
      <p
        className="font-mono mt-1 text-[10px]"
        style={{ color: "color-mix(in srgb, var(--starlight) 60%, transparent)" }}
      >
        {isConstant(bar) ? "Fixed reference value, not live data" : "tap figure above for source"}
      </p>
    </div>
  );
}

function BarChartCard({ chart, wide }: { chart: Extract<Chart, { kind: "bar" }>; wide?: boolean }) {
  const colours = useChartColours();
  const reduced = useReducedMotion();
  const values = chart.bars.map((b) => b.value).filter((v) => v > 0);
  const useLog =
    values.length > 1 && Math.max(...values) / Math.min(...values) > 1000;
  const height = Math.max(150, chart.bars.length * 46 + 30);

  return (
    <ChartCard
      title={chart.title}
      subtitle={useLog ? "log scale" : undefined}
      source={chart.source}
      wide={wide}
    >
      <div style={{ height }} role="img" aria-label={`${chart.title}: ${chart.bars
        .map((b) => `${b.label} ${fmt.format(b.value)} ${chart.unit}`)
        .join("; ")}`}>
        {colours.ready ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart.bars} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 4 }}>
              <XAxis
                type="number"
                scale={useLog ? "log" : "auto"}
                domain={useLog ? ["auto", "auto"] : [0, "auto"]}
                allowDataOverflow={useLog}
                tickFormatter={(v: number) => fmtCompact.format(v)}
                tick={{ fill: colours.starlight, fillOpacity: 0.6, fontSize: 11 }}
                axisLine={{ stroke: colours.starlight, strokeOpacity: 0.15 }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={112}
                tick={(props) => <BarTick {...props} colour={colours.starlight} />}
                axisLine={{ stroke: colours.starlight, strokeOpacity: 0.15 }}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: colours.starlight, fillOpacity: 0.05 }}
                content={(props) => (
                  <BarTooltip
                    active={props.active}
                    payload={props.payload as ReadonlyArray<{ payload?: ChartBar }> | undefined}
                    unit={chart.unit}
                  />
                )}
              />
              <Bar
                dataKey="value"
                radius={[0, 6, 6, 0]}
                barSize={18}
                isAnimationActive={!reduced}
                animationDuration={180}
              >
                {chart.bars.map((bar) => (
                  <Cell
                    key={`${bar.factId}-${bar.label}`}
                    fill={bar.highlight ? colours.lastLight : colours.violetDusk}
                    fillOpacity={isConstant(bar) ? 0.3 : 1}
                    stroke={isConstant(bar) ? colours.violetDusk : undefined}
                    strokeDasharray={isConstant(bar) ? "4 3" : undefined}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : null}
      </div>
    </ChartCard>
  );
}

// ---------- ISS map ----------

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <span
      className="font-mono inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px]"
      style={{
        borderColor: "color-mix(in srgb, var(--starlight) 15%, transparent)",
        backgroundColor: "color-mix(in srgb, var(--starlight) 4%, transparent)",
        color: "var(--starlight)",
      }}
    >
      <span style={{ color: "color-mix(in srgb, var(--starlight) 60%, transparent)" }}>{label}</span>
      {value}
    </span>
  );
}

function IssMapCard({
  chart,
  source,
  wide,
}: {
  chart: Extract<Chart, { kind: "iss-map" }>;
  source: string;
  wide?: boolean;
}) {
  const reduced = useReducedMotion();
  const x = chart.lon + 180;
  const y = 90 - chart.lat;
  const meridians = Array.from({ length: 13 }, (_, i) => i * 30);
  const parallels = Array.from({ length: 7 }, (_, i) => i * 30);

  return (
    <ChartCard title={chart.title} source={source} wide={wide}>
      <svg
        viewBox="-2 -2 364 184"
        className="block h-auto w-full"
        role="img"
        aria-label={`ISS at latitude ${fmt.format(chart.lat)}°, longitude ${fmt.format(chart.lon)}°`}
      >
        <rect
          x={0}
          y={0}
          width={360}
          height={180}
          rx={4}
          style={{ fill: "color-mix(in srgb, var(--starlight) 3%, transparent)" }}
        />
        {meridians.map((m) => (
          <line
            key={`m-${m}`}
            x1={m}
            y1={0}
            x2={m}
            y2={180}
            strokeWidth={0.5}
            style={{ stroke: "color-mix(in srgb, var(--starlight) 14%, transparent)" }}
          />
        ))}
        {parallels.map((p) => (
          <line
            key={`p-${p}`}
            x1={0}
            y1={p}
            x2={360}
            y2={p}
            strokeWidth={p === 90 ? 0.9 : 0.5}
            style={{
              stroke: `color-mix(in srgb, var(--starlight) ${p === 90 ? 30 : 14}%, transparent)`,
            }}
          />
        ))}
        {[-60, -30, 0, 30, 60].map((lat) => (
          <text
            key={`lat-${lat}`}
            x={3}
            y={90 - lat - 2}
            fontSize={6}
            style={{ fill: "color-mix(in srgb, var(--starlight) 45%, transparent)" }}
            fontFamily="var(--font-geist-mono), monospace"
          >
            {lat}°
          </text>
        ))}
        <circle cx={x} cy={y} r={9} style={{ fill: "color-mix(in srgb, var(--last-light) 22%, transparent)" }} />
        {reduced ? (
          <circle
            cx={x}
            cy={y}
            r={7}
            fill="none"
            strokeWidth={0.8}
            style={{ stroke: "color-mix(in srgb, var(--last-light) 70%, transparent)" }}
          />
        ) : (
          <motion.circle
            cx={x}
            cy={y}
            fill="none"
            strokeWidth={0.8}
            style={{ stroke: "var(--last-light)" }}
            initial={{ r: 3, opacity: 0.9 }}
            animate={{ r: 14, opacity: 0 }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <circle cx={x} cy={y} r={3} style={{ fill: "var(--last-light)" }} />
      </svg>
      <div className="mt-3 flex flex-wrap gap-2">
        <Chip label="Lat" value={`${fmt.format(chart.lat)}°`} />
        <Chip label="Lon" value={`${fmt.format(chart.lon)}°`} />
        <Chip label="Altitude" value={`${fmt.format(chart.altitudeKm)} km`} />
        <Chip label="Speed" value={`${fmt.format(chart.speedKmh)} km/h`} />
      </div>
    </ChartCard>
  );
}

// ---------- launch timeline ----------

function formatLaunchDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBD";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function TimelineCard({
  chart,
  wide,
}: {
  chart: Extract<Chart, { kind: "timeline" }>;
  wide?: boolean;
}) {
  return (
    <ChartCard title={chart.title} source={chart.source} wide={wide}>
      <ol
        className="relative grid gap-3"
        style={{ gridTemplateColumns: `repeat(${chart.items.length}, minmax(0, 1fr))` }}
      >
        <span
          aria-hidden="true"
          className="absolute top-[5px] right-0 left-0 h-px"
          style={{ backgroundColor: "color-mix(in srgb, var(--starlight) 25%, transparent)" }}
        />
        {chart.items.map((item: TimelineItem) => (
          <li key={`${item.factId}-${item.label}`} className="relative min-w-0 pt-5">
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 h-[11px] w-[11px] rounded-full border-2"
              style={{
                backgroundColor: item.isro ? "var(--horizon-pink)" : "var(--violet-dusk)",
                borderColor: "color-mix(in srgb, var(--ink) 70%, transparent)",
              }}
            />
            <p className="font-mono text-[11px]" style={{ color: "color-mix(in srgb, var(--starlight) 60%, transparent)" }}>
              {formatLaunchDate(item.date)}
            </p>
            <p className="font-sans mt-1 line-clamp-3 text-[12px] leading-snug" title={item.label}>
              {item.label}
            </p>
            {item.isro ? (
              <span
                className="font-mono mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] tracking-[0.1em]"
                style={{
                  color: "var(--horizon-pink)",
                  borderColor: "color-mix(in srgb, var(--horizon-pink) 50%, transparent)",
                }}
              >
                ISRO
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </ChartCard>
  );
}

// ---------- image ----------

function isApodHost(src: string) {
  try {
    const u = new URL(src);
    return u.protocol === "https:" && u.hostname === "apod.nasa.gov";
  } catch {
    return false;
  }
}

function ImageCard({ chart, wide }: { chart: Extract<Chart, { kind: "image" }>; wide?: boolean }) {
  const showImage = chart.mediaType !== "video" && isApodHost(chart.src);
  return (
    <ChartCard title={chart.title} source={chart.credit} wide={wide}>
      {showImage ? (
        <div
          className="relative aspect-[4/3] w-full overflow-hidden rounded-xl"
          style={{ backgroundColor: "color-mix(in srgb, var(--ink) 60%, transparent)" }}
        >
          <Image
            src={chart.src}
            alt={chart.caption || "NASA astronomy picture of the day"}
            fill
            sizes="(min-width: 768px) 760px, 100vw"
            className="object-contain"
          />
        </div>
      ) : (
        <a
          href={chart.src}
          target="_blank"
          rel="noopener noreferrer"
          className="font-sans inline-flex items-center gap-1 underline decoration-dotted underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ color: "var(--twilight-lilac)", outlineColor: "var(--twilight-lilac)" }}
        >
          {chart.mediaType === "video" ? "Watch today's video ↗" : "Open today's picture ↗"}
        </a>
      )}
      {chart.caption ? (
        <p className="font-sans mt-2 text-[13px] leading-snug">{chart.caption}</p>
      ) : null}
      <p
        className="font-mono mt-1 text-[11px]"
        style={{ color: "color-mix(in srgb, var(--starlight) 60%, transparent)" }}
      >
        Credit · {chart.credit}
      </p>
    </ChartCard>
  );
}

// ---------- grid ----------

export function AnswerCharts({ charts, facts }: { charts?: Chart[]; facts: Fact[] }) {
  if (!charts || charts.length === 0) return null;
  const sourceOf = (id: string) => facts.find((f) => f.id === id)?.source ?? "Live data";
  const single = charts.length === 1;

  return (
    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
      {charts.map((chart, i) => {
        const key = `${chart.kind}-${i}`;
        // Maps, pictures and timelines read better full width.
        const wide = single || chart.kind !== "bar";
        switch (chart.kind) {
          case "bar":
            return <BarChartCard key={key} chart={chart} wide={wide} />;
          case "iss-map":
            return <IssMapCard key={key} chart={chart} source={sourceOf(chart.factIds[0])} wide={wide} />;
          case "timeline":
            return <TimelineCard key={key} chart={chart} wide={wide} />;
          case "image":
            return <ImageCard key={key} chart={chart} wide={wide} />;
        }
      })}
    </div>
  );
}
